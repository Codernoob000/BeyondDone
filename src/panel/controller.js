// Runs the panel's reads and owns its state. React only draws this state.
//
// Keeping it outside the component lets Node test the timing problems that
// matter here: repeated clicks, late responses and controlled retries.

import { createDraft, draftBasis } from './drafts.js';
import { cleanChoices, describeError, initialChoice, isValidResult, validateSettings } from './viewModel.js';

const blankSettings = {
  choices: { fields: [], projects: [] },
  field: { choice: null, manual: '' },
  project: { choice: null, manual: '' },
  errors: {},
  // Changes when the form is rebuilt, so uncontrolled text boxes start fresh.
  revision: 0
};

export const initialState = {
  screen: 'start', // 'start', 'settings' or 'results'
  busy: null, // null, 'settings' or 'requests'
  error: null,
  isWaiting: false, // true while Jira's requested retry delay is running
  settings: blankSettings,
  config: null,
  result: null,
  drafts: {} // Open drafts by request key: { text, basis, revision, wasReset }
};

// Browsers fire longer timers immediately, so cap the delay.
const MAX_DELAY = 2 ** 31 - 1;

function startTimer(callback, milliseconds) {
  const id = setTimeout(callback, milliseconds);
  return () => clearTimeout(id);
}

export function createController({ issueKey, discoverConfig, loadImpact, schedule = startTimer }) {
  let state = initialState;
  let listener = null;
  let latestRequest = 0;
  let lastAction = null;
  let cancelTimer = null;

  function update(changes) {
    state = { ...state, ...changes };
    listener?.(state);
  }

  // Every read passes through here. One read runs at a time, and a response
  // counts only if its number is still the latest when it arrives.
  async function run(busy, retry, read, onSuccess, onFailure) {
    if (state.busy || state.isWaiting) return;
    lastAction = retry; // Only a read that starts may replace the retry action.
    const request = ++latestRequest;
    // Clear the old rows first. A failure must not leave stale customers up.
    update({ busy, error: null, result: null });
    let value;
    let failure = null;
    try {
      value = await read();
    } catch (error) {
      failure = describeError(error);
    }
    if (request !== latestRequest) return;
    if (failure) {
      onFailure(failure);
      if (failure.retryAfterSeconds) wait(failure.retryAfterSeconds);
    } else {
      onSuccess(value);
    }
  }

  // This single timer only re-enables the buttons. It never sends a request.
  function wait(seconds) {
    update({ isWaiting: true });
    cancelTimer = schedule(() => {
      cancelTimer = null;
      update({ isWaiting: false });
    }, Math.min(seconds * 1000, MAX_DELAY));
  }

  function showSettings(discovered, error) {
    const choices = cleanChoices(discovered);
    update({
      busy: null,
      screen: 'settings',
      error,
      settings: {
        choices,
        field: initialChoice(choices.fields, state.config?.affectedFieldId),
        project: initialChoice(choices.projects, state.config?.supportProjectKey),
        errors: {},
        revision: state.settings.revision + 1
      }
    });
  }

  function findSettings() {
    return run(
      'settings',
      findSettings,
      () => discoverConfig(issueKey),
      discovered => showSettings(discovered, null),
      // Manual entry stays available when discovery fails.
      failure => {
        showSettings(null, failure);
        dropDraftsIfDenied(failure);
      }
    );
  }

  function loadPage(page) {
    const { config } = state;
    if (!config) return undefined;
    return run(
      'requests',
      () => loadPage(page),
      async () => {
        const result = await loadImpact(issueKey, config, page);
        if (!isValidResult(result, issueKey, page)) throw Object.assign(new Error(), { code: 'BAD_DATA' });
        return result;
      },
      result => update({ busy: null, screen: 'results', result, drafts: keepDrafts(result.rows) }),
      failure => {
        update({
          busy: null,
          // Return to the form when the settings themselves are the problem.
          screen: failure.code === 'SETUP' ? 'settings' : 'results',
          error: failure
        });
        dropDraftsIfDenied(failure);
      }
    );
  }

  // Drafts can name a customer, so drop them when access is lost.
  function dropDraftsIfDenied(failure) {
    if (failure.code === 'DENIED') update({ drafts: {} });
  }

  // Keep edits while their evidence is unchanged. Drafts for requests on
  // another page are kept too, so paging does not lose work.
  function keepDrafts(rows) {
    const drafts = { ...state.drafts };
    for (const row of rows) {
      const draft = drafts[row.ticketKey];
      if (!draft || draft.basis === draftBasis(row)) continue;
      const text = createDraft(row);
      if (text === null) delete drafts[row.ticketKey];
      else drafts[row.ticketKey] = newDraft(row, text, true);
    }
    return drafts;
  }

  function newDraft(row, text, wasReset) {
    const revision = (state.drafts[row.ticketKey]?.revision ?? 0) + 1;
    return { text, basis: draftBasis(row), revision, wasReset };
  }

  function setDraft(ticketKey, draft) {
    update({ drafts: { ...state.drafts, [ticketKey]: draft } });
  }

  return {
    getState: () => state,

    // Connects React and returns the cleanup function that useEffect expects.
    connect(onChange) {
      listener = onChange;
      onChange(state);
      return () => {
        listener = null;
        latestRequest++; // Ignore any response that arrives after unmounting.
        cancelTimer?.();
        cancelTimer = null;
        // A remount of the same controller must not start out locked.
        state = { ...state, busy: null, isWaiting: false };
      };
    },

    findSettings,

    // `part` is 'field' or 'project'. `change` is { choice } or { manual }.
    editSettings(part, change) {
      if (state.busy) return;
      const { settings } = state;
      update({
        settings: {
          ...settings,
          [part]: { ...settings[part], ...change },
          errors: { ...settings.errors, [part]: undefined }
        }
      });
    },

    submitSettings() {
      if (state.busy || state.isWaiting) return undefined;
      const { errors, config } = validateSettings(state.settings);
      if (!config) {
        update({ settings: { ...state.settings, errors } });
        return undefined;
      }
      const isSame = config.affectedFieldId === state.config?.affectedFieldId &&
        config.supportProjectKey === state.config?.supportProjectKey;
      update({ config, drafts: isSame ? state.drafts : {} });
      return loadPage(0);
    },

    loadPage,
    refresh: () => loadPage(state.result?.page ?? 0),
    retry: () => lastAction?.(),

    openDraft(ticketKey) {
      const row = state.result?.rows.find(item => item.ticketKey === ticketKey);
      const text = row && createDraft(row);
      if (text) setDraft(ticketKey, newDraft(row, text, false));
    },

    editDraft(ticketKey, text) {
      const draft = state.drafts[ticketKey];
      if (draft) setDraft(ticketKey, { ...draft, text });
    },

    discardDraft(ticketKey) {
      const drafts = { ...state.drafts };
      delete drafts[ticketKey];
      update({ drafts });
    }
  };
}
