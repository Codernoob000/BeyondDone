import api, { route } from '@forge/api';
import { checkImpact, parseRead } from './agent/check.js';

export async function check(payload) {
  return checkImpact(payload, path => {
    const { key, fields } = parseRead(path);
    const query = new URLSearchParams({ fields });
    return api.asUser().requestJira(route`/rest/api/3/issue/${key}?${query}`);
  }, process.env.BEYONDDONE_APPROVED_LABELS);
}
