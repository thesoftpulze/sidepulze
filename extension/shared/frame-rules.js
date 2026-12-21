// Lets the side panel frame sites that normally refuse to be framed.
//
// Sites send X-Frame-Options and a CSP frame-ancestors directive to stop
// other pages from embedding them. We drop those two headers, but only
// for frames the panel itself opens (initiator = this extension) or that
// the framed sites open while signing in (initiator = one of their own
// domains). A random page that frames chatgpt.com still gets blocked as
// usual, so your accounts stay protected from clickjacking everywhere else.

const RULE_ID = 1;

export async function applyFrameRules(domains) {
  const rule = {
    id: RULE_ID,
    priority: 1,
    action: {
      type: 'modifyHeaders',
      responseHeaders: [
        { header: 'x-frame-options', operation: 'remove' },
        { header: 'content-security-policy', operation: 'remove' },
      ],
    },
    condition: {
      resourceTypes: ['sub_frame'],
      requestDomains: domains,
      initiatorDomains: [chrome.runtime.id, ...domains],
    },
  };

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [RULE_ID],
    addRules: domains.length ? [rule] : [],
  });
}
