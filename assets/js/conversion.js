/* Google Ads conversion tracking — Contact conversion (AW-18408395388/OCWFCNCdiuscEPyk58lE)
 *
 * Fires on: the "Hire me" nav button, and any email / LinkedIn / Telegram link.
 * Deliberately NOT on GitHub links.
 *
 * Every tracked link is either a mailto: or a target="_blank" link, so the page
 * never unloads on click and the beacon always has time to send. We therefore
 * call gtag_report_conversion() with no URL — it reports the conversion and lets
 * the browser navigate normally. Hijacking navigation via the event_callback
 * would silently break these links for anyone whose blocker stops gtag.js.
 */

// Google's snippet, verbatim — kept global so it can also be used inline.
function gtag_report_conversion(url) {
  var callback = function () {
    if (typeof(url) != 'undefined') {
      window.location = url;
    }
  };
  gtag('event', 'conversion', {
      'send_to': 'AW-18408395388/OCWFCNCdiuscEPyk58lE',
      'event_callback': callback
  });
  return false;
}
window.gtag_report_conversion = gtag_report_conversion;

document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;

    var href = a.getAttribute('href') || '';

    // GitHub is explicitly excluded from the Contact conversion.
    if (/github\.com/i.test(href)) return;

    var isContact = a.classList.contains('nav-cta')
        || /^mailto:/i.test(href)
        || /linkedin\.com/i.test(href)
        || /t\.me\//i.test(href);

    if (!isContact) return;
    if (typeof gtag !== 'function') return;

    gtag_report_conversion();
}, true);
