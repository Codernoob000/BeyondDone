import React, { useEffect, useState } from 'react';
import {
  Box, Button, ErrorMessage, Heading, HelperMessage, Inline, Label, Link, Lozenge,
  SectionMessage, Select, Spinner, Stack, Strong, Text, TextArea, Textfield, xcss
} from '@forge/react';
import { createController } from './controller.js';
import { MANUAL, resultView, selectOptions } from './viewModel.js';

// UI Kit only renders components from @forge/react, so there is no HTML here.
// All state and timing rules live in controller.js.

// Only tokens in this version of UI Kit are used. Unknown tokens are ignored.
const card = {
  borderColor: 'color.border',
  borderRadius: 'radius.medium',
  borderStyle: 'solid',
  borderWidth: 'border.width',
  padding: 'space.150'
};
const cardStyle = xcss(card);
// A thicker red border makes a recurrence easy to find. The text label says the same.
const recurrenceCardStyle = xcss({
  ...card,
  borderColor: 'color.border.danger',
  borderWidth: 'border.width.selected'
});
const summaryStyle = xcss({
  backgroundColor: 'elevation.surface.sunken',
  borderRadius: 'radius.medium',
  padding: 'space.150'
});
const nextStepStyle = xcss({
  backgroundColor: 'color.background.neutral',
  borderRadius: 'radius.small',
  paddingBlock: 'space.075',
  paddingInline: 'space.100'
});

// Jira adds a top margin to every paragraph that is not the first item in its
// container. That misaligns text in a row and adds gaps between lines. Giving
// each paragraph its own Box leaves Stack and Inline in control of the spacing.
function Line({ children, ...textProps }) {
  return <Box><Text {...textProps}>{children}</Text></Box>;
}

// One labeled fact. Wrapping text keeps it readable in a narrow panel.
function Fact({ label, children }) {
  return <Line><Strong>{label}:</Strong> {children}</Line>;
}

// A list of discovered choices, plus a text box for manual entry.
function Setting({ id, label, help, manualLabel, placeholder, choices, value, error, isDisabled, onEdit }) {
  const options = selectOptions(choices, manualLabel);
  const isManual = value.choice === MANUAL;
  const manualId = id + '-manual';
  return <Stack space="space.050">
    <Label labelFor={choices.length ? id : manualId}>{label}</Label>
    {choices.length > 0 && <Select
      inputId={id}
      options={options}
      value={options.find(option => option.value === value.choice) ?? null}
      placeholder="Choose one"
      isDisabled={isDisabled}
      isInvalid={Boolean(error) && !isManual}
      onChange={option => onEdit({ choice: option?.value ?? null })}
    />}
    {isManual && choices.length > 0 && <Label labelFor={manualId}>{manualLabel}</Label>}
    {/* defaultValue avoids cursor jumps, because UI Kit events are asynchronous. */}
    {isManual && <Textfield
      id={manualId}
      defaultValue={value.manual}
      placeholder={placeholder}
      isDisabled={isDisabled}
      isInvalid={Boolean(error)}
      onChange={event => onEdit({ manual: event.target.value })}
    />}
    {error ? <ErrorMessage>{error}</ErrorMessage> : <HelperMessage>{help}</HelperMessage>}
  </Stack>;
}

function Settings({ state, controller, isLocked }) {
  const { settings } = state;
  return <Stack space="space.150" key={settings.revision}>
    <Heading size="small" as="h3">Confirm where to look</Heading>
    <Setting
      id="beyonddone-field"
      label="Affected versions field"
      help="The field on this bug that lists affected versions."
      manualLabel="Enter a field ID"
      placeholder="versions or customfield_12345"
      choices={settings.choices.fields}
      value={settings.field}
      error={settings.errors.field}
      isDisabled={Boolean(state.busy)}
      onEdit={change => controller.editSettings('field', change)}
    />
    <Setting
      id="beyonddone-project"
      label="Support project"
      help="The project that holds the linked customer requests."
      manualLabel="Enter a project key"
      placeholder="SUP"
      choices={settings.choices.projects}
      value={settings.project}
      error={settings.errors.project}
      isDisabled={Boolean(state.busy)}
      onEdit={change => controller.editSettings('project', change)}
    />
    <Inline space="space.100" shouldWrap>
      <Button appearance="primary" isDisabled={isLocked} onClick={controller.submitSettings}>Check requests</Button>
      <Button appearance="subtle" isDisabled={isLocked} onClick={controller.findSettings}>Find settings again</Button>
    </Inline>
  </Stack>;
}

function Draft({ ticketKey, draft, controller }) {
  const id = 'beyonddone-draft-' + ticketKey;
  return <Stack space="space.050">
    <Label labelFor={id}>{'Draft reply for ' + ticketKey}</Label>
    <TextArea
      key={draft.revision}
      id={id}
      defaultValue={draft.text}
      minimumRows={8}
      resize="vertical"
      onChange={event => controller.editDraft(ticketKey, event.target.value)}
    />
    <HelperMessage>
      {draft.wasReset
        ? 'The evidence changed, so this draft was rewritten. Review it before you copy it.'
        : 'Review and edit this text, then copy it into the request. BeyondDone does not send or save it.'}
    </HelperMessage>
    <Inline><Button appearance="subtle" onClick={() => controller.discardDraft(ticketKey)}>
      {'Discard draft for ' + ticketKey}
    </Button></Inline>
  </Stack>;
}

function RequestLink({ row }) {
  return row.href ? <Link href={row.href} openNewTab>{row.ticketKey}</Link> : row.ticketKey;
}

function Request({ row, draft, controller }) {
  return <Box xcss={row.isRecurrence ? recurrenceCardStyle : cardStyle}>
    <Stack space="space.100">
      <Stack space="space.050">
        {/* In a narrow panel the status moves below the customer name. */}
        <Inline space="space.100" rowSpace="space.050" alignBlock="center" spread="space-between" shouldWrap>
          <Line weight="semibold">
            <RequestLink row={row} />{!row.isUnavailable && ' · ' + row.customer}
          </Line>
          <Lozenge appearance={row.appearance} maxWidth="100%">{row.label}</Lozenge>
        </Inline>
        {/* Strong always uses the normal text size, so small text sets a weight instead. */}
        {!row.isUnavailable && <Inline space="space.100" rowSpace="space.025" alignBlock="center" shouldWrap>
          <Line size="small" weight="semibold">{'Reported version: ' + row.installedVersion}</Line>
          <Line size="small" color="color.text.subtle">
            {'Request status: ' + row.supportStatus + (row.lastEdit ? ' · Last Jira edit: ' + row.lastEdit : '')}
          </Line>
        </Inline>}
      </Stack>
      <Fact label="Evidence">{row.evidence}</Fact>
      <Box xcss={nextStepStyle}>
        <Inline space="space.100" rowSpace="space.050" alignBlock="center" spread="space-between" shouldWrap>
          <Fact label="Next step">{row.nextAction}</Fact>
          {!draft && row.canDraft && <Button spacing="compact" onClick={() => controller.openDraft(row.ticketKey)}>
            {'Draft reply for ' + row.ticketKey}
          </Button>}
        </Inline>
      </Box>
      {draft && <Draft ticketKey={row.ticketKey} draft={draft} controller={controller} />}
    </Stack>
  </Box>;
}

// The answer first, then how the requests divide, then the release facts.
function Summary({ view }) {
  const { summary } = view;
  return <Box xcss={summaryStyle}>
    <Stack space="space.100">
      {view.rows.length > 0 && <Heading size="small" as="h3">{summary.headline}</Heading>}
      {view.rows.length > 0 && <Inline space="space.075" rowSpace="space.075" shouldWrap>
        {summary.statuses.map(status => <Lozenge key={status.label} appearance={status.appearance} maxWidth="100%">
          {status.label + ': ' + status.count}
        </Lozenge>)}
      </Inline>}
      <Inline space="space.200" rowSpace="space.050" shouldWrap>
        <Fact label="Engineering issue">{view.issueKey + ' · ' + view.engineeringStatus}</Fact>
        <Fact label="Affected versions">{view.affectedVersions}</Fact>
        <Fact label="Released fix">{view.releasedFixes}</Fact>
        <Fact label="Visible linked requests">{String(view.visibleCount)}</Fact>
      </Inline>
      <Line size="small" color="color.text.subtle">
        {!view.isEmpty && 'Versions and outcomes come from customer reports in Jira request descriptions. BeyondDone does not verify installations. '}
        {view.hasEditTimes && 'A Jira edit can be unrelated to the customer report. '}
        {view.checkedAt && 'Checked at ' + view.checkedAt + '.'}
      </Line>
    </Stack>
  </Box>;
}

// A released fix that still fails can mean the closed bug is not fixed, so it
// appears above the list. The wording does not claim to know the cause.
function RecurrenceWarning({ rows, scope }) {
  const isOne = rows.length === 1;
  return <SectionMessage appearance="warning" title="Problem reported again on a released fix">
    <Text>
      {rows.map((row, index) => <React.Fragment key={row.ticketKey}>
        {index > 0 && ', '}<RequestLink row={row} />
      </React.Fragment>)}
      {(isOne ? ' reports' : ' report') + ' that the problem continues on a version listed as fixed' + scope +
        '. Investigate before treating this bug as resolved for ' + (isOne ? 'this customer.' : 'these customers.')}
    </Text>
  </SectionMessage>;
}

function Results({ state, controller, isLocked }) {
  const view = resultView(state.result);
  const { pages } = view;
  return <Stack space="space.150">
    <Summary view={view} />
    {view.recurrences.length > 0 && <RecurrenceWarning rows={view.recurrences} scope={view.summary.scope} />}
    {view.isEmpty && <SectionMessage appearance="information" title="No linked requests found">
      <Text>{'No visible requests in ' + state.config.supportProjectKey +
        ' are linked to this issue with "relates to". Requests you cannot access are not counted.'}</Text>
    </SectionMessage>}
    {view.rows.length > 0 && <Stack space="space.100">
      {view.rows.map(row => <Request
        key={row.ticketKey}
        row={row}
        draft={state.drafts[row.ticketKey]}
        controller={controller}
      />)}
    </Stack>}
    {pages.isNeeded && <Inline space="space.100" rowSpace="space.050" alignBlock="center" spread="space-between" shouldWrap>
      <Line>{pages.range}</Line>
      <Inline space="space.100" shouldWrap>
        <Button spacing="compact" isDisabled={isLocked || pages.previousPage === null} onClick={() => controller.loadPage(pages.previousPage)}>Previous page</Button>
        <Button spacing="compact" isDisabled={isLocked || pages.nextPage === null} onClick={() => controller.loadPage(pages.nextPage)}>Next page</Button>
      </Inline>
    </Inline>}
  </Stack>;
}

function Panel({ issueKey, discoverConfig, loadImpact }) {
  // The function form creates one controller and keeps it between renders.
  const [controller] = useState(() => createController({ issueKey, discoverConfig, loadImpact }));
  const [state, setState] = useState(controller.getState);
  useEffect(() => controller.connect(setState), [controller]);

  const isLocked = Boolean(state.busy) || state.isWaiting;
  const { error } = state;
  return <Stack space="space.150">
    {state.screen === 'start' && <Stack space="space.100">
      <Text>This issue may be done, but is each customer's problem solved? Check the linked support requests.</Text>
      <Inline><Button appearance="primary" isDisabled={isLocked} onClick={controller.findSettings}>Check customer impact</Button></Inline>
    </Stack>}
    {state.screen === 'results' && <Inline space="space.100" shouldWrap>
      <Button spacing="compact" isDisabled={isLocked} onClick={controller.refresh}>Refresh</Button>
      <Button spacing="compact" appearance="subtle" isDisabled={isLocked} onClick={controller.findSettings}>Change settings</Button>
    </Inline>}
    {error && <SectionMessage appearance={error.code === 'RATE_LIMIT' ? 'warning' : 'error'} title={error.title}>
      <Stack space="space.100">
        <Text>{error.message}</Text>
        {state.screen === 'settings' && error.code !== 'SETUP' && <Line>You can also enter the settings yourself below.</Line>}
        {/* A settings error needs an edit first, so a plain retry would not help. */}
        {error.code !== 'SETUP' && <Inline>
          <Button isDisabled={isLocked} onClick={controller.retry}>{state.isWaiting ? 'Waiting to retry' : 'Try again'}</Button>
        </Inline>}
      </Stack>
    </SectionMessage>}
    {state.busy && <Inline space="space.100" alignBlock="center">
      <Spinner size="small" label="Loading" />
      <Line>{state.busy === 'settings' ? 'Finding fields and projects…' : 'Checking linked requests…'}</Line>
    </Inline>}
    {state.screen === 'settings' && <Settings state={state} controller={controller} isLocked={isLocked} />}
    {state.screen === 'results' && state.result && <Results state={state} controller={controller} isLocked={isLocked} />}
  </Stack>;
}

// The key gives each issue its own panel. Switching issues discards every
// result, setting and draft, even if the parent forgets to set a key.
export function ImpactPanel(props) {
  return <Panel key={props.issueKey} {...props} />;
}
