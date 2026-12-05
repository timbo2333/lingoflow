async function openArticleImport(page) {
  if (await page.locator("#learningImport").isVisible()) return;
  const entry = page.locator("#learningImportNav");
  if (!await entry.isVisible()) await page.locator("#learningMenuButton").click();
  await entry.click();
}

module.exports = { openArticleImport };
