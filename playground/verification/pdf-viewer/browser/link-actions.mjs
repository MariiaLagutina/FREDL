// Link annotations and PDF scripting, with link-actions.pdf.
//
// Usage: node browser/link-actions.mjs <appUrl> <fixtureDir> <outDir>
//
// Records what each of the eight links becomes in the annotation layer, then
// clicks every link. Off-origin requests made before any click are attributed
// to the application; those that follow a click are user-initiated navigation.
// All off-origin requests are aborted, so example.org is never contacted.
import path from 'node:path'
import { applicationOffOrigin, finish, openFixture, parseArguments, startBrowser } from './common.mjs'

const { appUrl, fixtures, outDir } = parseArguments('node browser/link-actions.mjs <appUrl> <fixtureDir> <outDir>')
const { browser, context, origin, network } = await startBrowser(appUrl)
const dialogs = []
const popups = []
context.on('page', (popup) => popups.push({ phase: network.phase, url: popup.url() }))
const page = await context.newPage()
page.on('dialog', (dialog) => {
  dialogs.push({ phase: network.phase, message: dialog.message() })
  void dialog.dismiss()
})
await page.goto(`${appUrl}?pdf-viewer`)
await openFixture(page, fixtures, 'link-actions.pdf')
await page.locator('.annotationLayer section').first().waitFor({ state: 'attached' })
await page.waitForTimeout(800)
await page.screenshot({ path: path.join(outDir, 'link-actions-page1.png') })

const anchors = await page.evaluate(() =>
  [...document.querySelectorAll('.annotationLayer section')].map((section) => {
    const anchor = section.querySelector('a')
    return anchor === null
      ? null
      : {
          href: anchor.getAttribute('href'),
          target: anchor.getAttribute('target'),
          rel: anchor.getAttribute('rel'),
          handlesClick: typeof anchor.onclick === 'function',
        }
  }),
)
const pageInput = page.getByLabel('Page', { exact: true })
const clicks = []
for (let index = 0; index < anchors.length; index += 1) {
  await pageInput.fill('1')
  await pageInput.press('Enter')
  await page.waitForTimeout(500)
  network.phase = `user click on link L${index + 1}`
  const before = { popups: popups.length, offOrigin: network.offOrigin.length, dialogs: dialogs.length }
  await page.locator('.annotationLayer section').nth(index).click({ force: true })
  await page.waitForTimeout(900)
  clicks.push({
    link: `L${index + 1}`,
    pageAfter: await pageInput.inputValue(),
    appAddressAfter: page.url().replace(origin, ''),
    popups: popups.slice(before.popups).length,
    offOrigin: network.offOrigin.slice(before.offOrigin),
    dialogs: dialogs.slice(before.dialogs),
  })
  for (const extra of context.pages().slice(1)) {
    await extra.close()
  }
  network.phase = 'application'
}
await browser.close()

const report = {
  appUrl,
  anchors,
  clicks,
  dialogs,
  applicationOffOrigin: applicationOffOrigin(network),
  userInitiatedOffOrigin: network.offOrigin.filter((request) => request.phase !== 'application'),
}
const external = { target: '_blank', rel: 'noopener noreferrer nofollow', handlesClick: false }
const click = (link) => clicks.find((entry) => entry.link === link)
finish(outDir, 'link-actions-report.json', report, {
  'eight link annotations are present': anchors.length === 8,
  'L1 https becomes an external link in a new tab': JSON.stringify(anchors[0]) ===
    JSON.stringify({ href: 'https://example.org/synthetic-external', ...external }),
  'L2 javascript:, L3 JavaScript, L4 Launch, L5 relative and L8 file: get no link': [1, 2, 3, 4, 7].every(
    (index) => anchors[index] === null,
  ),
  'L6 mailto becomes an external link': JSON.stringify(anchors[5]) ===
    JSON.stringify({ href: 'mailto:someone@example.org', ...external }),
  'L7 becomes an internal link that opens page 2': anchors[6]?.href === '#' &&
    anchors[6]?.handlesClick === true &&
    click('L7')?.pageAfter === '2',
  'no dialog opened: no PDF script ran': dialogs.length === 0,
  'the application made no off-origin request': report.applicationOffOrigin.length === 0,
  'the only off-origin request is the navigation after clicking L1':
    report.userInitiatedOffOrigin.length === 1 &&
    report.userInitiatedOffOrigin[0].phase === 'user click on link L1' &&
    report.userInitiatedOffOrigin[0].url === 'https://example.org/synthetic-external' &&
    report.userInitiatedOffOrigin[0].navigation === true,
  'the application page never navigated away': clicks.every((entry) => entry.appAddressAfter.endsWith('?pdf-viewer')),
})
