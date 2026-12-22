/* Measured with headless Chrome, 1280px wide, 22 December 2026. MB is everything the home page transferred in one visit. */
window.TODAY = [
  { id: 'poc', n: 'Our POC', u: 'wsrkim.github.io/wingstop-webapp', mb: 0.4, s: 'Next.js, base for the design system', p: 'Light because photos are still placeholders. Its colours, type and header carry into all six versions.' },
  { id: 'uk', n: 'United Kingdom', u: 'wingstop.co.uk', mb: 78.1, s: 'Angular 19, shared template', p: 'The hero video alone is 67.7 MB.' },
  { id: 'kr', n: 'South Korea', u: 'wingstop.co.kr', mb: 16.1, s: 'Angular 19, shared template', p: 'Plays Singapore’s hero video. The page language is set to “kr”; the code for Korean is “ko”.' },
  { id: 'es', n: 'Spain', u: 'wingstop.es', mb: 15.5, s: 'Angular 19, shared template', p: 'Streams its hero video from France’s staging folder.' },
  { id: 'ca', n: 'Canada', u: 'wingstop.ca', mb: 14.4, s: 'Angular 17, separate build', p: 'An older build with its own code.' },
  { id: 'ae', n: 'United Arab Emirates', u: 'wingstop.ae', mb: 9.4, s: 'WordPress', p: 'Holds a 49.6 MB hero video. No main heading (h1) on the page.' },
  { id: 'sg', n: 'Singapore', u: 'wingstop.com.sg', mb: 8.8, s: 'Angular 19, shared template', p: 'The lightest of the four sites on the shared template.' },
  { id: 'id', n: 'Indonesia', u: 'wingstop.id', mb: 6.2, s: 'Custom app', p: 'No page language set. 7 of 21 images have no text description.' },
  { id: 'mx', n: 'Mexico', u: 'wingstop.com.mx', mb: 4.5, s: 'Separate build', p: 'No main heading (h1) on the page.' },
  { id: 'fr', n: 'France', u: 'wingstop.fr', mb: 3.2, s: 'Drupal 9', p: 'The lightest full site here. No main heading (h1) on the page.' },
  { id: 'gulf', n: 'Gulf holding page', u: 'wingstop.com.kw', mb: 0.5, s: 'Static page in file storage', p: 'Says “Our website is currently unavailable” and links to delivery apps in four countries.' }
];
window.LESSONS = [
  ['One shared template already runs four countries', 'UK, Spain, Singapore and South Korea serve the same Angular build with a content feed per country. The other six each run on something different.', 'The new kit keeps that idea and adds what the shared build lacks: right-to-left, delivery-app ordering and a pre-opening page.'],
  ['Hero video is the heaviest thing on the page', 'The UK home page moved 78.1 MB in one visit.', 'Every hero in this kit is built from still images and code, as the POC’s was. No video file.'],
  ['Markets borrow each other’s files', 'Spain plays a file from France’s staging folder. Korea plays Singapore’s video.', 'Each market owns its images in Strapi, with one shared default set.'],
  ['Some markets launch before ordering is ready', 'The Gulf page sends people to delivery apps country by country.', 'Ordering is one setting: own checkout, delivery apps, or both. Switch the market to UAE in the top bar to see it.'],
  ['The basics vary by country', 'Three sites have no main heading, one has the wrong language code, one has none.', 'Language, direction and headings come from the market record, so a new country gets them right by default.']
];
