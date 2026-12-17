import { requestJira } from '@forge/bridge';
import { createLoader } from './loader.js';

// Bridge performs each request with the current viewer's Jira permissions.
// Constructing the loader does no work until the viewer invokes an action.
export const { discoverConfig, loadImpact } = createLoader(path => requestJira(path));
