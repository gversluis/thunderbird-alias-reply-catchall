browser.windows.onCreated.addListener(async (window) => {
  if (window.type !== "messageCompose") return;
  const [tab] = await browser.tabs.query({ windowId: window.id });
  const details = await browser.compose.getComposeDetails(tab.id);

  if (details.type !== "reply" && details.type !== "replyAll") return;
  const originalFromName = (details.from.match(/^(.*?)\s*<[^\s]*?@[^\s]*>/)||['',''])[1];
  console.log("Catchall alias reply...", details);

  const originalMsg = await browser.messages.get(details.relatedMessageId);
  console.log("Catchall alias originalMsg...", originalMsg);
  const allRecipients = [...originalMsg.recipients, ...originalMsg.ccList, ...originalMsg.bccList];
  console.log("Catchall alias originalMsg.recipients...", allRecipients);

  const msgFull = await browser.messages.getFull(details.relatedMessageId);
  const xOriginalTo = msgFull.headers["x-original-to"]?.[0];
  console.log("Catchall alias xOriginalTo...", xOriginalTo, msgFull);

  const accounts = await browser.accounts.list();
  const allIdentities = accounts.flatMap(a => a.identities);
  console.log("Catchall alias allIdentities...", allIdentities);

  const matchedIdentity = allIdentities.find(identity => allRecipients.some(r => r.includes(identity.email)));
  if (matchedIdentity) {
    console.log("Catchall alias matchedIdentity...", matchedIdentity);
    browser.compose.setComposeDetails(tab.id, { identityId: matchedIdentity.id });
  }

  let matchedRecipient = allRecipients.find(recipient => recipient.match(xOriginalTo));
  console.log("Catchall alias matchedRecipient...", matchedRecipient);
  if (matchedRecipient) {
    const onlyEmail = (matchedRecipient.match(/^<?([^\s]*?@[^\s]*?)>?$/)||['',''])[1];
    if (onlyEmail) matchedRecipient = `${originalFromName} <${onlyEmail}>`;
    browser.compose.setComposeDetails(tab.id, { from: matchedRecipient });
  } else if (xOriginalTo) {
    browser.compose.setComposeDetails(tab.id, { from: `${originalFromName} <${xOriginalTo}>` });
  }

});

console.log("Catchall alias starting...");