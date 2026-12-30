// One-time: turns the scraped copy into Kuber Dhan content (data/pages, data/chrome.json). Safe to re-run. Usage: node scripts/rebrand.mjs
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PAGES_DIR = path.join(ROOT, 'data/pages');
const CHROME_FILE = path.join(ROOT, 'data/chrome.json');

const PHOTOS = ['/kd/photos/members-meeting.jpg', '/kd/photos/office-front.jpg', '/kd/photos/members-vote.jpg', '/kd/photos/office-inside.jpg'];
const EMBLEM = '/kd/brand/emblem.png';

const COMMITTEE = [
  ['N.K. Mehra', 'President'],
  ['Jaswant Singh', 'Vice President'],
  ['Rahul Dwivedi', 'Secretary'],
  ['Sanjay Singh', 'Joint Secretary'],
  ['Rahul Dhillo', 'Treasurer'],
  ['Ramdas Gautam', 'Executive Member'],
  ['Priya', 'Executive Member'],
  ['Savita', 'Executive Member'],
];

// {{token}} values come from Site settings at render time (lib/site/render.ts).
const TEXT_RULES = [
  [/founded by Sh\.\s*Tarun Ojha \(FOUNDER\) (?:&amp;|&) Prashant Ojha \(PRESIDENT\) and registered under/g, 'registered under'],
  [/founded by Sh\.\s*Tarun Ojha \(FOUNDER\) (?:&amp;|&) Prashant\s*/g, 'registered under the Delhi Co-operative Societies Act, 2003 '],
  [/\s*The Society was registered with the Registrar of Cooperative Societies, Delhi on 01st of Nov 2021\./g, ''],
  [/Designed (?:&amp;|&) Developed by <strong><a href="https:\/\/parivartechnologies\.com\/"[^>]*>Parivar Technologies<\/a><\/strong>/g, 'Regd. No. {{regNo}}, Delhi Co-operative Societies Act, 2003'],
  [/>Scan (?:&amp;|&) Pay</g, '>UPI: ask at our office<'],
  [/Consultio is a professional consulting company/g, 'A registered thrift &amp; credit co-operative society'],
  [/At vero eos et accusamus et iusto odio digni goiku ssimos ducimus qui blanditiis praese\. Ntium voluum deleniti atque corrupti quos\./g, 'Registered under the Delhi Co-operative Societies Act, 2003 (Regd. No. {{regNo}}). We help our members save regularly and get loans when they need them.'],
  [/\b20\d\d © All rights reserved by/g, '© All rights reserved by'],
  [/\(henceforth referred to (?:AWADH JAN KALYAN|\{\{SHORTNAME\}\}) or the Society\)/g, '(henceforth referred to as {{SHORTNAME}} or the Society)'],
  [/\b(?:info|n?awadhjankalyansociety\.?)@(?:awadhjankalyansociety\.com|gmail\.com)\b/gi, '{{email}}'],
  [/\+91-(?:8448637274|9810774594)/g, '{{phone}}'],
  [/\+918448637274/g, '{{phoneTel}}'],
  [/\b918448637274\b/g, '{{whatsappDigits}}'],
  [/text=JaiShriRam\b/g, 'text=Hello'],
  [/https?:(?:\\?\/){2}(?:www\.)?facebook\.com(?:\\?\/)Awadhjankalyansociety(?:\\?\/)?/gi, '{{facebook}}'],
  [/https:\/\/www\.google\.com\/search\?q=awadh[^"'\s<]*/g, '{{mapsUrl}}'],
  [/https:\/\/maps\.app\.goo\.gl\/aSX9D61PsGbNxo9U6/g, '{{mapsUrl}}'],
  [/(?:Old No\. )?B-(?:85|177)\b[^<"\\]*?Delhi[-, ]*(?:110092|92)\b/g, '{{address}}'],
  [/(<span class="slide-in-container"><span class="[^"]*">)Awadh(<\/span><\/span>) <span class="slide-in-container"><span class="[^"]*">Jan<\/span><\/span> <span class="slide-in-container"><span class="[^"]*">Kalyan<\/span><\/span>/g, '$1{{shortName}}$2'],
  [/(\\?\/)author\1awadh\1/g, '$1author$1admin$1'],
  [/("(?:content|name|caption)":\s*\\?"?)awadh(?=\\?")/g, '$1Admin'],
  [/(rel=\\?"author\\?">|<\/i>)awadh</g, '$1Admin<'],
  [/AWADH(?:&nbsp;|\s)+JAN(?:&nbsp;|\s)+KALYAN/g, '{{SHORTNAME}}'],
  [/Awadh(?:&nbsp;|\s|%20)+Jan(?:&nbsp;|\s|%20)+Kalyan/gi, '{{shortName}}'],
  [/\bawadh(?= Kanyadaan)/gi, '{{shortName}}'],
  [/अवध जन कल्याण/g, '{{hindiName}}'],
  [/\b10763\b/g, '{{regNo}}'],
  [/(\{\{(email|phone)\}\})(?:(?:\s|&nbsp;|<br\s*\/?>|,|\/)*\{\{\2\}\})+/g, '$1'],
];

const SLASH = '(?:\\\\?/)';
const imageRule = (oldPath, url) => {
  const [stem, ext] = [oldPath.replace(/\.\w+$/, ''), oldPath.match(/\.\w+$/)[0]];
  const pattern = `${SLASH}wp-content${SLASH}uploads${SLASH}${stem.split('/').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(SLASH)}(?:-\\d+x\\d+)?\\${ext}`;
  return [new RegExp(pattern, 'g'), url];
};

const photo = (i) => PHOTOS[i % PHOTOS.length];
const IMAGE_RULES = [
  imageRule('2019/10/logo-web.png', '/brand/logo.svg'),
  imageRule('2023/05/LOGO-AWADH-SOCIETY-1.png', EMBLEM),
  imageRule('2019/10/awadhjankalyan-QR-copy.jpg', EMBLEM),
  imageRule('2023/05/awadhjankalyan-QR-copy.jpg', EMBLEM),
  imageRule('2023/05/tarun-ojha-founder-2.jpeg', EMBLEM),
  imageRule('2023/05/president.jpg', EMBLEM),
  imageRule('2023/06/CERTIFIICATER.jpg', '/kd/photos/office-front.jpg'),
  imageRule('2024/04/breadcum-banner.jpg', '/kd/photos/page-banner.jpg'),
  imageRule('2023/05/WhatsApp-Image-2023-05-20-at-12.01.35-PM.jpeg', '/kd/photos/office-inside.jpg'),
  imageRule('2023/05/WhatsApp-Image-2023-05-17-at-4.25.35-PM.jpeg', '/wp-content/uploads/2023/05/deposit-scheems.jpg'),
  imageRule('2023/05/WhatsApp-Image-2023-05-17-at-4.25.35-PM-2.jpeg', '/wp-content/uploads/2023/05/saving.webp'),
  imageRule('2019/11/WhatsApp-Image-2023-05-17-at-4.25.35-PM-2.jpeg', '/wp-content/uploads/2023/05/MEMBERSHIP.webp'),
  imageRule('2023/06/fd-op.jpg', '/wp-content/uploads/2023/05/fd_banner.jpg'),
  imageRule('2023/06/rd-op.jpg', '/wp-content/uploads/2023/05/Recurring-deposit-1024x512-1.jpg'),
  ...['4.17.19-PM', '4.17.19-PM-1', '4.17.20-PM-1', '4.17.21-PM-1'].map((s, i) => imageRule(`2023/05/WhatsApp-Image-2023-05-17-at-${s}.jpeg`, photo(i))),
];

// Event photos of the other society, matched by file name; each becomes one of our photos.
const EVENT_PHOTO = /(?:\\?\/)wp-content(?:\\?\/)uploads(?:\\?\/)20(?:24|25)(?:\\?\/)\d\d(?:\\?\/)(?:awad-society|IMG-20\d{6}-WA|AGM-2025)[\w.-]*?\.(?:jpe?g|png)/g;

function rewriteString(s) {
  let out = s;
  for (const [re, to] of TEXT_RULES) out = out.replace(re, to);
  for (const [re, to] of IMAGE_RULES) out = out.replace(re, to);
  let n = 0;
  const seen = new Map();
  out = out.replace(EVENT_PHOTO, (m) => {
    const key = m.replace(/\\\//g, '/').replace(/-\d+x\d+(?=\.\w+$)/, '');
    if (!seen.has(key)) seen.set(key, photo(n++));
    return seen.get(key);
  });
  return out;
}

function walk(value) {
  if (typeof value === 'string') return rewriteString(value);
  if (Array.isArray(value)) return value.map(walk);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)]));
  return value;
}

const WP_HEAD_RELS = new Set(['alternate', 'https://api.w.org/', 'EditURI', 'shortlink', 'profile', 'pingback', 'wlwmanifest']);

function cleanHead(head) {
  return head
    .filter((n) => !(n.tag === 'link' && WP_HEAD_RELS.has(n.attrs.rel)))
    .filter((n) => !(n.tag === 'meta' && (n.attrs.name === 'generator' || n.attrs.name === 'author')))
    .filter((n) => !(n.tag === 'meta' && /^og:image:(width|height)$/.test(n.attrs.property ?? '')))
    .map((n) => {
      const key = n.attrs.property ?? n.attrs.name;
      if (n.tag === 'meta' && /^(og:image|og:image:secure_url|twitter:image)$/.test(key ?? '')) return { ...n, attrs: { ...n.attrs, content: EMBLEM } };
      if (n.tag === 'meta' && key === 'og:site_name') return { ...n, attrs: { ...n.attrs, content: '{{shortName}} Co-operative (Urban) Thrift & Credit Society Ltd.' } };
      return n;
    });
}

const fragment = (html) => cheerio.load(html, null, false);

/** Founder & President block -> the Managing Committee from the office signboard. */
function committee(html) {
  const $ = fragment(html);
  const heading = $('h3 .sp-main').filter((_, e) => /Our Founder/.test($(e).text()));
  if (!heading.length) return html;
  heading.text(' Our Managing Committee ');
  const grid = heading.closest('section').find('.ct-grid-inner');
  const template = grid.children('.grid-item').first().clone();
  grid.children('.grid-item').remove();
  for (const [name, role] of COMMITTEE.slice().reverse()) {
    const item = template.clone();
    item.find('img').attr({ src: EMBLEM, alt: name, width: '336', height: '336' });
    item.find('.item--title').text(` ${name} `);
    item.find('.item--position').text(role);
    grid.prepend(item);
  }
  return $.html();
}

/** The old society's bank account and QR are removed; members are sent to the office instead. */
function bankDetails(html) {
  const $ = fragment(html);
  const section = $('section.elementor-top-section').filter((_, e) => /Bank Details|Payment Details/.test($(e).text()));
  if (!section.length) return html;
  const rows = section.find('h5');
  rows.first().replaceWith('<p>For bank transfer and UPI details, please call <a href="tel:{{phoneTel}}">{{phone}}</a> or visit our office at {{address}}.</p>');
  rows.slice(1).closest('.elementor-element.elementor-widget').remove();
  section.find('h3 .sp-main, h3 span').first().text(' Payment Details ');
  return $.html();
}

function keepFirst(html, containerSel, childSel, count) {
  const $ = fragment(html);
  $(containerSel).each((_, c) => {
    $(c).children(childSel).slice(count).remove();
  });
  return $.html();
}

/** Top announcement bar: the new-member offer from the society's own signboard. */
function topBar(html) {
  if (!html.includes('fb-9051')) return html;
  const $ = fragment(html);
  const bar = $('.fb-9051');
  bar.attr('data-options', (bar.attr('data-options') ?? '').replace(/Uttam Nagar Branch/g, 'New member offer'));
  bar.find('p.has-text-align-center').html('🎁 <strong>Every new member gets a free gift from <mark style="background-color:#fcb900" class="has-inline-color has-black-color"> {{shortName}} Society </mark></strong>');
  bar.find('a.firebox-block-button-element').text('Visit Us');
  return $.html();
}

// FAQ answers use only facts already on the site (Membership and scheme pages).
const FAQ = [
  ['Who can become a member?', 'Any person who has attained the age of 18 years and is capable of entering a valid contract can become a member. See the Membership page or visit our office for details.'],
  ['What documents do I need to join?', 'ID proof (Aadhaar card, PAN card), address proof (electricity or water bill), a rent agreement if you live on rent, and two latest passport-size photos.'],
  ['Is TDS deducted on the interest I earn?', 'No. No TDS is deducted on the interest earned on deposits.'],
  ['What is the minimum amount for a saving account?', 'Rs. 100, and after that any amount in multiples of Rs. 100. It is a zero balance account and you get a passbook.'],
  ['How can I deposit money?', 'Through any online mode (UPI, NEFT, debit or credit card) or by cash or cheque at our office.'],
  ['Can I take a loan against my deposit?', 'Yes. Members can take a loan against their FD or RD. Please bring your FD certificate when you apply.'],
];

const removeSectionsWith = ($, widgetType) => $(`[data-widget_type="${widgetType}"]`).closest('section.elementor-top-section').remove();

function setHeading($, scope, sub, title, text) {
  if (sub !== null) scope.find('.item--sub-title').first().text(` ${sub} `);
  scope.find('.item--title .sp-main').first().text(` ${title} `);
  scope.find('[data-widget_type="text-editor.default"] .elementor-widget-container').first().text(text);
}

function faqPage(html) {
  const $ = fragment(html);
  if (!$('[data-widget_type="ct_accordion.default"]').length) return html;
  const sections = $('section.elementor-top-section');
  setHeading($, sections.eq(0), 'FAQ', 'Questions members often ask', 'Answers to the questions members ask us most. For anything else, call {{phone}} or visit our office.');
  $('[data-widget_type="ct_accordion.default"]').each((w, widget) => {
    $(widget).find('.ct-accordion-item').each((i, item) => {
      const [q, a] = FAQ[w * 3 + i] ?? FAQ[0];
      $(item).find('.ct-ac-title-text').contents().first().replaceWith(` ${q} `);
      $(item).find('.ct-ac-content').text(a);
    });
  });
  setHeading($, sections.eq(2), null, 'Still have a question?', 'For any question about membership, deposits or loans, call us, write to us or visit our office.');
  const boxes = $('[data-widget_type="ct_fancy_box.default"]');
  const contacts = [
    ['Head office address:', '{{address}}', '{{mapsUrl}}'],
    ['Call for help:', '{{phone}}', 'tel:{{phoneTel}}'],
    ['Mail for information:', '{{email}}', 'mailto:{{email}}'],
  ];
  boxes.each((i, box) => {
    const [title, value, href] = contacts[i] ?? contacts[0];
    $(box).find('.item--title').text(` ${title} `);
    $(box).find('.item--description').text(value);
    $(box).find('a.item--link').attr('href', href);
  });
  removeSectionsWith($, 'ct_clients_list.default');
  return $.html();
}

function careersPage(html) {
  const $ = fragment(html);
  if (!$('[data-widget_type="ct_career_grid.default"]').length) return html;
  setHeading($, $('section.elementor-top-section').eq(0), 'Careers', 'Work with {{shortName}} Society', 'We do not have open positions listed right now. To work with us, send your CV to {{email}} or visit our office at {{address}}.');
  removeSectionsWith($, 'ct_career_grid.default');
  removeSectionsWith($, 'ct_clients_list.default');
  return $.html();
}

function teamPage(html) {
  const $ = fragment(html);
  const grid = $('[data-widget_type="ct_team_grid.default"] .ct-grid-inner');
  if (!grid.length) return html;
  setHeading($, $('section.elementor-top-section').eq(0), 'Team', 'Our Managing Committee', 'The society is run by its elected Managing Committee, listed on our office board.');
  const template = grid.children('.grid-item').first().clone();
  grid.children('.grid-item').remove();
  for (const [name, role] of COMMITTEE.slice().reverse()) {
    const item = template.clone();
    item.find('img').attr({ src: EMBLEM, alt: name, title: name }).removeAttr('srcset').removeAttr('sizes');
    item.find('.item--title').text(` ${name} `);
    item.find('.item--position').text(role);
    item.find('.item--image > a[href="/team-details/"]').each((_, a) => { $(a).replaceWith($(a).contents()); });
    item.find('.item--button, .item--social').remove();
    grid.prepend(item);
  }
  removeSectionsWith($, 'ct_clients_list.default');
  return $.html();
}

/** Demo comments, dead brochure/certificate links and the old society's form PDFs. */
function cleanup(html) {
  const $ = fragment(html);
  $('.comments-area').remove();
  $('ol.wp-block-latest-comments').closest('.widget').remove();
  $('ol.wp-block-latest-comments').remove();
  $('.elementor-widget')
    .filter((_, w) => /^\s*(Brochures|Download Our Latest Schemes)\s*$/.test($(w).text()) || $(w).find('a[href="/certificate.jpeg"]').length > 0)
    .remove();
  $('a[href="/brouchure.pdf"]').attr('href', '/contact/').removeAttr('target').html('<i aria-hidden="true" class="fas fa-phone-alt"></i> Contact Us');
  $('a[href="/forms/sa.pdf"]').each((_, a) => {
    $(a).attr('href', 'tel:{{phoneTel}}').removeAttr('target');
    $(a).contents().filter((__, n) => n.type === 'text' && /Download Here/.test(n.data)).replaceWith(' Call Now ');
  });
  $('a').each((_, a) => {
    $(a).contents().filter((__, n) => n.type === 'text' && /Call nowe/.test(n.data)).each((__, n) => { n.data = n.data.replace('Call nowe', 'Call now'); });
  });
  return $.html();
}

/** Footer social icons point at Site settings (twitter/youtube/whatsapp had no link); an Instagram icon is added. */
function footerSocial(html) {
  const $ = fragment(html);
  const links = { twitter: '{{twitter}}', youtube: '{{youtube}}', whatsapp: 'https://wa.me/{{whatsappDigits}}' };
  for (const [name, href] of Object.entries(links)) $(`a.elementor-social-icon-${name}`).attr({ href, target: '_blank' });
  const facebook = $('a.elementor-social-icon-facebook').first().parent();
  if (facebook.length && !$('a.elementor-social-icon-instagram').length) {
    const insta = facebook.clone();
    insta
      .find('a')
      .attr('class', (_, c) => c.replace('elementor-social-icon-facebook', 'elementor-social-icon-instagram'))
      .attr('href', '{{instagram}}');
    insta.find('.elementor-screen-only').text('Instagram');
    insta.find('i').attr('class', 'fab fa-instagram');
    facebook.after(insta);
  }
  return $.html();
}

function rebrandPage(slug, page) {
  let out = walk(page);
  out.head = cleanHead(out.head);
  out.tail = topBar(out.tail);
  out.afterFooter = topBar(out.afterFooter);
  out.main = cleanup(out.main);
  if (slug === 'faq') out.main = faqPage(out.main);
  if (slug === 'careers') out.main = careersPage(out.main);
  if (slug === 'team') out.main = teamPage(out.main);
  if (slug === 'about') out.main = committee(out.main);
  if (slug === 'online-payment') out.main = bankDetails(out.main);
  if (slug === 'gallery') out.main = keepFirst(out.main, '.gallery', 'figure.gallery-item', PHOTOS.length);
  if (slug === 'index') out.main = keepFirst(out.main, '.ct-gallery-carousel1 .ct-slick-carousel', 'div', PHOTOS.length);
  return out;
}

for (const file of fs.readdirSync(PAGES_DIR)) {
  const full = path.join(PAGES_DIR, file);
  const slug = file.replace(/\.json$/, '');
  fs.writeFileSync(full, JSON.stringify(rebrandPage(slug, JSON.parse(fs.readFileSync(full, 'utf8')))));
}
const chrome = walk(JSON.parse(fs.readFileSync(CHROME_FILE, 'utf8')));
chrome.footer = footerSocial(chrome.footer);
fs.writeFileSync(CHROME_FILE, JSON.stringify(chrome));

const left = [];
for (const file of [...fs.readdirSync(PAGES_DIR).map((f) => path.join(PAGES_DIR, f)), CHROME_FILE]) {
  const text = fs.readFileSync(file, 'utf8');
  for (const m of text.matchAll(/.{0,50}(?:awadh|अवध|Ojha|8448637274|9810774594|10763).{0,50}/gi)) left.push(`${path.basename(file)}: ${m[0]}`);
}
console.log(left.length ? `Still mentions the old society:\n${left.join('\n')}` : 'No old-society mentions left.');
