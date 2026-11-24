// Writes src/content/listings/*.json from the package and software prices read on the retailers' and
// brands' own pages. Run: node scripts/build-listings.mjs. Every number here was read on the page in its
// `url` or `sources`; re-read the pages and edit this file when prices change, then re-run.
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';

const READ = '2026-11-23';
// Shop Indoor Golf SIG packages ship without a projector. Its cheapest projector option on the package
// pages we read (SkyTrak ST MAX SIG, Garmin R50 SIG) is the Optoma ZW351ST-B at +$500.
const SIG_PROJECTOR = 500;

const R = {
  ROS: { name: 'Rain or Shine Golf', line: 'SwingBay or retractable screen, Optoma ZW350ST projector, SwingTurf mat; first-year software varies by monitor' },
  SIG: { name: 'Shop Indoor Golf', line: 'SIG enclosure, SIGPRO screen, mat; no projector (cheapest add-on +$500)' },
  PB: { name: 'PlayBetter', line: 'SimStudio COMPLETE: enclosure, impact screen, side barriers, hitting and putting mats, Optoma ZW350ST projector' },
  TGS: { name: 'Total Golf Simulators', line: "Carl's Place DIY enclosure and screen, HotShot mat, BenQ short-throw projector" },
};
const PKG_SOURCES = {
  ROS: ['https://rainorshinegolf.com/collections/golf-simulator-packages'],
  SIG: ['https://shopindoorgolf.com/collections/golf-simulators'],
  PB: ['https://www.playbetter.com/collections/golf-simulator'],
  TGS: ['https://totalgolfsimulators.com/collections/sim-packages'],
};

// projector: true = included at the listed price, false = not included, null = not checked on that package's line
const p = (retailer, name, price, url, extra = {}) => ({
  retailer: R[retailer].name,
  retailerKey: retailer,
  name,
  price,
  url,
  projector: retailer === 'SIG' ? false : retailer === 'ROS' || retailer === 'PB' ? true : ('projector' in extra ? extra.projector : true),
  softwareIncluded: extra.software ?? null,
  note: extra.note ?? null,
});

const GSPRO = 'https://gsprogolf.com/';
const SW = {
  garmin: {
    plans: [{ name: 'Garmin Golf membership (Home Tee Hero, 43,000+ courses)', perYear: 99.99 }],
    courses: { label: 'Garmin Golf membership', perYear: 99.99 },
    gspro: { label: 'GSPro only; no Garmin plan needed for third-party software', perYear: 250 },
    note: 'Garmin says third-party simulators (GSPro, E6, Awesome Golf) need only their own subscription.',
    sources: ['https://www.garmin.com/en-US/garmin-technology/golf-science/monitors-simulators/simulators-subscriptions/', 'https://www.garmin.com/en-US/p/850633/', GSPRO],
  },
  skytrak: {
    plans: [
      { name: 'Essential (no course play)', perYear: 99.99 },
      { name: 'Core: Foresight (50+ courses)', perYear: 299.99 },
      { name: 'Core: Trackman (50+ courses)', perYear: 349.99 },
      { name: 'Elite (100+ courses)', perYear: 599.99 },
    ],
    courses: { label: 'Core: Foresight', perYear: 299.99 },
    gspro: null,
    note: 'SkyTrak is not on GSPro’s list of supported launch monitors as of the date we read it.',
    sources: ['https://www.skytrakgolf.com/pages/membership', GSPRO],
  },
  mevoGen2: {
    plans: [{ name: 'FS Golf app with 8 E6 Connect courses for life', perYear: 0 }],
    courses: { label: 'Included: 8 E6 Connect courses, no subscription', perYear: 0 },
    gspro: { label: 'GSPro', perYear: 250 },
    note: 'FlightScope states no mandatory monthly or annual subscription for the Mevo Gen2.',
    sources: ['https://flightscope.com/pages/mevo-gen2', GSPRO],
  },
  gsproOnly: (who) => ({
    plans: [],
    courses: { label: 'GSPro (the brand’s own plans were not checked)', perYear: 250 },
    gspro: { label: 'GSPro', perYear: 250 },
    note: `${who}'s own software plans were not checked; the course-play figure uses GSPro, which lists this monitor as supported and needs a Windows PC.`,
    sources: [GSPRO],
  }),
  uneekor: {
    plans: [
      { name: 'Player (free: driving range, no third-party software)', perYear: 0 },
      { name: 'Pro (third-party software, Refine with 5 courses)', perYear: 199 },
      { name: 'Pro+ (Pro plus a GSPro year)', perYear: 299 },
      { name: 'Champion+ (with GSPro)', perYear: 499 },
      { name: 'Ultimate+ (with GSPro)', perYear: 699 },
    ],
    courses: { label: 'Pro (Refine, 5 courses)', perYear: 199 },
    gspro: { label: 'Pro+ (includes GSPro); the free Player plan does not allow third-party software', perYear: 299 },
    note: 'GSPro on a Uneekor needs at least the Pro plan. Pro+ at $299 is cheaper than Pro plus a separate GSPro licence ($449).',
    sources: ['https://uneekor.com/en-us/discover/software-and-memberships', GSPRO],
  },
  foresight: {
    plans: [
      { name: 'Foresight+ Free (core data, 10 sessions of history)', perYear: 0 },
      { name: 'Foresight+ Silver', perYear: 199 },
      { name: 'Course Pass add-on, 42 courses (needs Silver or Gold)', perYear: 295 },
      { name: 'Course Pass Pro add-on, 136 courses', perYear: 595 },
      { name: 'Foresight+ Gold (third-party integrations)', perYear: 599 },
    ],
    courses: { label: 'Silver plus Course Pass', perYear: 494 },
    gspro: { label: 'Foresight+ Gold plus a separate GSPro licence', perYear: 849 },
    note: 'Foresight says Silver members cannot use GSPro; Gold members can, with a separate GSPro subscription.',
    sources: ['https://plus.foresightsports.com/', GSPRO],
  },
  rapsodo: {
    plans: [
      { name: 'Core', perYear: 199.99 },
      { name: 'Rapsodo Studios (adds 4K courses)', perYear: 399.99 },
    ],
    courses: { label: 'Rapsodo Studios', perYear: 399.99 },
    gspro: { label: 'GSPro (whether a Rapsodo plan is also needed was not stated on the pages we read)', perYear: 250 },
    note: 'Rapsodo prices read from the text of Rapsodo’s membership page as shown in search results.',
    sources: ['https://rapsodo.com/pages/rapsodo-golf-memberships', GSPRO],
  },
  square: {
    plans: [{ name: 'No subscription; 1,000 welcome credits, more sold as needed', perYear: 0 }],
    courses: { label: 'GSPro (Square course credits are not priced on the pages we read)', perYear: 250 },
    gspro: { label: 'GSPro', perYear: 250 },
    note: 'Square Golf says no subscription is needed for practice features; course play uses credits.',
    sources: ['https://squaregolf.com/pages/faq-gq', GSPRO],
  },
  kit: {
    plans: [
      { name: 'Full Swing Premium App', perYear: 99 },
      { name: 'KIT Basic gameplay (E6 Connect features, rotating content)', perYear: 299 },
      { name: 'Full Swing GOLF for KIT', perYear: 499 },
    ],
    courses: { label: 'KIT Basic gameplay', perYear: 299 },
    gspro: { label: 'GSPro (whether a KIT plan is also needed was not stated)', perYear: 250 },
    note: 'Full Swing prices read from the text of Full Swing’s own pages as shown in search results.',
    sources: ['https://www.fullswinggolf.com/full-swing-studio/', 'https://www.fullswinggolf.com/blog/full-swing-kit-gameplay-software-basic-subscription-package/', GSPRO],
  },
  trackman: {
    plans: [
      { name: 'Home (about 70 courses)', perYear: 700 },
      { name: 'Home Complete (550+ courses)', perYear: 1100 },
    ],
    courses: { label: 'Trackman Home (first year included with the iO)', perYear: 700 },
    gspro: null,
    note: 'Trackman is not on GSPro’s supported list; course play runs on Trackman’s own software.',
    sources: ['https://www.trackman.com/golf/products/tech-setup', 'https://www.trackman.com/blog/golf-simulator-sim-builder-guide', GSPRO],
  },
  apogee: {
    plans: [],
    courses: null,
    gspro: null,
    note: 'TruGolf’s own software prices were not checked, and the Apogee is not on GSPro’s supported list, so no software cost is computed.',
    sources: [GSPRO],
  },
};

const M = [
  {
    id: 'garmin-approach-r10', name: 'Garmin Approach R10', brand: 'Garmin', url: 'https://www.garmin.com/en-US/p/695391',
    tech: 'Radar, sits behind the golfer', sw: SW.garmin,
    packages: [
      p('TGS', 'Garmin R10 Golf Simulator Package', 3099, 'https://totalgolfsimulators.com/collections/sim-packages/products/garmin-r10-golf-simulator-package', { note: 'BenQ TH671ST projector included (read on the package page).' }),
      p('ROS', 'Garmin Approach R10 Retractable', 3740.99, 'https://rainorshinegolf.com/products/garmin-r10-retractable-golf-simulator-package'),
      p('ROS', 'Garmin Approach R10 SwingBay', 3898.99, 'https://rainorshinegolf.com/products/garmin-r10-swingbay-golf-simulator-package', { software: 'GSPro first year ($250 value)' }),
    ],
    differentiator: 'The cheapest full package in this comparison and the cheapest course play: $99.99 a year of Garmin Golf runs Home Tee Hero with no PC. That makes it the lowest five-year total here, but it reads the ball by radar from behind you, so it needs more depth behind the hitting spot than the camera units that sit beside the ball.',
    bestFor: 'A first simulator on a fixed budget, especially if you do not want to buy a gaming PC.',
    skipIf: 'Your room is short from hitting spot to screen, or you want club-face data.',
    watchOut: ['Total Golf Simulators’ cheaper R10 packages under $2,000 are net-only practice setups, not full simulators, and are left out here.'],
  },
  {
    id: 'garmin-approach-r50', name: 'Garmin Approach R50', brand: 'Garmin', url: 'https://www.garmin.com/en-US/garmin-technology/golf-science/monitors-simulators/simulators-subscriptions/',
    tech: 'Camera, sits beside the ball, built-in screen', sw: SW.garmin,
    packages: [
      p('SIG', 'Garmin Approach R50 SIG Golf Simulator Package', 6499.99, 'https://shopindoorgolf.com/products/garmin-approach-r50-golf-simulator-package'),
      p('PB', 'Garmin Approach R50 with PlayBetter SimStudio COMPLETE', 7494.99, 'https://www.playbetter.com/products/garmin-approach-r50-home-golf-simulator-studio-package', { note: 'Also includes a wireless HDMI transmitter.' }),
      p('ROS', 'Garmin Approach R50 Retractable', 7839.99, 'https://rainorshinegolf.com/products/garmin-approach-r50-retractable-golf-simulator-package'),
      p('ROS', 'Garmin Approach R50 SwingBay', 7998.99, 'https://rainorshinegolf.com/products/garmin-approach-r50-swingbay-golf-simulator-package'),
      p('TGS', 'Garmin R50 Approach Golf Simulator Package, Upgrade', 9099, 'https://totalgolfsimulators.com/collections/sim-packages/products/garmin-r50-approach-golf-simulator-package-upgrade', { note: 'BenQ TK701STi projector and upgraded screen (read on the package page).' }),
    ],
    differentiator: 'The widest price spread in this comparison for one monitor: $6,999.99 ready to play at Shop Indoor Golf (with its $500 projector) against $9,099 at Total Golf Simulators, a $2,099 gap for the same R50. Software stays at Garmin’s $99.99 a year, the cheapest course play among camera units here.',
    bestFor: 'Camera accuracy beside the ball without a PC or a $300-plus yearly plan.',
    skipIf: 'You plan to play GSPro anyway; then cheaper GSPro-ready cameras exist.',
    watchOut: ['Shop Indoor Golf’s price does not include a projector; we add its cheapest option ($500).'],
  },
  {
    id: 'skytrak-st-max', name: 'SkyTrak ST Max', brand: 'SkyTrak', url: 'https://www.skytrakgolf.com/',
    tech: 'Photometric camera, sits beside the ball', sw: SW.skytrak,
    packages: [
      p('SIG', 'SkyTrak ST MAX SIG Golf Simulator Package', 3895, 'https://shopindoorgolf.com/products/skytrak-st-max-golf-simulator-package', { software: 'SkyTrak Basic Plan' }),
      p('PB', 'SkyTrak ST MAX with PlayBetter SimStudio COMPLETE', 4695, 'https://www.playbetter.com/products/skytrak-st-max-with-playbetter-simstudio-complete-package', { software: '1 year Foresight Course Play ($250 value), 14-day Essential trial' }),
      p('ROS', 'SkyTrak ST Max Retractable', 5190.99, 'https://rainorshinegolf.com/products/skytrak-st-max-retractable-golf-simulator-package'),
      p('ROS', 'SkyTrak ST Max SwingBay', 5349, 'https://rainorshinegolf.com/products/skytrak-st-max-swingbay-golf-simulator-package'),
    ],
    differentiator: 'Cheap to buy, dear to run: course play starts at $299.99 a year (Core: Foresight), three times Garmin’s, and SkyTrak is not on GSPro’s supported list, so there is no cheaper route. Over five years the software ($1,500) adds about a third to the cheapest package.',
    bestFor: 'Someone who wants SkyTrak’s own app and course libraries and does not want a PC.',
    skipIf: 'You want GSPro.',
    watchOut: ['PlayBetter’s package includes a year of Foresight course play, which offsets the first year of software.'],
  },
  {
    id: 'skytrak-st-pro', name: 'SkyTrak ST Pro', brand: 'SkyTrak', url: 'https://www.skytrakgolf.com/',
    tech: 'Photometric camera, sits beside the ball', sw: SW.skytrak,
    packages: [
      p('SIG', 'SkyTrak ST PRO SIG Golf Simulator Package', 7039.99, 'https://shopindoorgolf.com/products/skytrak-st-pro-golf-simulator-package'),
    ],
    differentiator: 'Only one full package for it among the four retailers we read, so there is no price to compare against. Same SkyTrak software costs as the ST Max ($299.99 a year for course play) and the same missing GSPro support, at roughly $3,000 more for the package.',
    bestFor: 'SkyTrak owners upgrading inside the SkyTrak ecosystem.',
    skipIf: 'You want to compare prices or play GSPro.',
    watchOut: ['Shop Indoor Golf also lists ST Pro garage and DIY studio packages; their contents were not checked, so they are left out.'],
  },
  {
    id: 'flightscope-mevo-gen2', name: 'FlightScope Mevo Gen2', brand: 'FlightScope', url: 'https://flightscope.com/pages/mevo-gen2',
    tech: 'Radar, sits behind the golfer', sw: SW.mevoGen2,
    packages: [
      p('SIG', 'FlightScope Mevo Gen2 SIG Golf Simulator Package', 3249.99, 'https://shopindoorgolf.com/products/flightscope-mevo-gen2-golf-simulator-package'),
      p('TGS', 'FlightScope Mevo Gen 2 Golf Simulator Package', 3965, 'https://totalgolfsimulators.com/collections/sim-packages/products/flightscope-mevo-gen-2-golf-simulator-package'),
      p('PB', 'FlightScope Mevo Gen2 with PlayBetter SimStudio COMPLETE', 4144, 'https://www.playbetter.com/products/flightscope-mevo-gen2-with-playbetter-simstudio-complete-golf-simulator-studio-package'),
      p('ROS', 'FlightScope Mevo Gen2 Retractable', 4439.99, 'https://rainorshinegolf.com/products/flightscope-mevo-2-retractable-golf-simulator-package'),
      p('ROS', 'FlightScope Mevo Gen2 SwingBay', 4599, 'https://rainorshinegolf.com/products/flightscope-mevo-2-swingbay-golf-simulator-package'),
    ],
    differentiator: 'The only monitor here with course play at no yearly cost: FlightScope includes 8 E6 Connect courses for life and states no mandatory subscription. Eight courses is a small library, but it makes the five-year total equal to the package price, and GSPro ($250 a year) is there when you want more.',
    bestFor: 'A buyer who hates subscriptions and can live with eight courses at first.',
    skipIf: 'You want hundreds of courses from day one without a PC.',
    watchOut: ['The cheapest package at each of the four retailers falls within $690 once Shop Indoor Golf’s projector is counted.'],
  },
  {
    id: 'flightscope-mevo-plus', name: 'FlightScope Mevo+', brand: 'FlightScope', url: 'https://flightscope.com/',
    tech: 'Radar, sits behind the golfer', sw: SW.gsproOnly('FlightScope'),
    packages: [
      p('SIG', 'FlightScope Mevo+ SIG Golf Simulator Package', 3899.99, 'https://shopindoorgolf.com/products/flightscope-mevo-golf-simulator-package'),
      p('TGS', 'FlightScope Mevo+ Golf Simulator Package with Optoma Projector', 5042.37, 'https://totalgolfsimulators.com/collections/sim-packages/products/4-5-6-000-sim-package-mevo-rsg-1'),
    ],
    differentiator: 'Costs more than the newer Mevo Gen2 at both retailers that sell both ($650 more at Shop Indoor Golf, $1,077 more at Total Golf Simulators), and we could not confirm on FlightScope’s pages that it carries the Gen2’s no-subscription courses. Check the Gen2 first.',
    bestFor: 'Someone who specifically wants the Mevo+ hardware.',
    skipIf: 'The Mevo Gen2 fits your room; it is cheaper here.',
    watchOut: ['Software figure assumes GSPro; FlightScope’s own Mevo+ plans were not checked.'],
  },
  {
    id: 'flightscope-x3c', name: 'FlightScope X3C', brand: 'FlightScope', url: 'https://flightscope.com/',
    tech: 'Radar, sits behind the golfer', sw: SW.gsproOnly('FlightScope'),
    packages: [
      p('ROS', 'FlightScope X3C SwingBay', 15449, 'https://rainorshinegolf.com/products/flightscope-x3c-swingbay-golf-simulator-package'),
    ],
    differentiator: 'A pro-grade radar sold here in one package only. At $15,449 it costs about $1,850 less than the cheapest Trackman iO package and runs GSPro (listed as FlightScope X3), so five years of software is $1,250 instead of Trackman’s $3,500.',
    bestFor: 'Outdoor and indoor use with one unit, at Trackman-level price.',
    skipIf: 'You only play indoors; camera units at half the price cover that.',
    watchOut: ['GSPro lists the FlightScope X3; we assume the X3C is covered and you should confirm with the retailer.'],
  },
  {
    id: 'uneekor-eye-mini-lite', name: 'Uneekor EYE MINI Lite', brand: 'Uneekor', url: 'https://uneekor.com/en-us',
    tech: 'Camera, sits beside the ball, wired Ethernet', sw: SW.uneekor,
    packages: [
      p('SIG', 'Uneekor EYE MINI Lite SIG Golf Simulator Package', 4299.99, 'https://shopindoorgolf.com/products/uneekor-eye-mini-lite-golf-simulator-package'),
      p('PB', 'Uneekor EYE MINI LITE with PlayBetter SimStudio COMPLETE', 4694, 'https://www.playbetter.com/products/uneekor-eye-mini-lite-golf-launch-monitor-simulator-studio-package'),
      p('ROS', 'Uneekor EYE MINI Lite Retractable', 5039.99, 'https://rainorshinegolf.com/products/uneekor-eye-mini-lite-retractable-package'),
      p('ROS', 'Uneekor EYE MINI Lite SwingBay', 5198, 'https://rainorshinegolf.com/products/uneekor-eye-mini-lite-swingbay-golf-simulator-package', { software: 'Uneekor Pro+ with GSPro, first year ($299 value)' }),
      p('TGS', 'Uneekor Eye Mini Lite Golf Simulator Package', 5500, 'https://totalgolfsimulators.com/collections/sim-packages/products/uneekor-eye-mini-lite-golf-simulator-package'),
    ],
    differentiator: 'Four retailers, $806 between the cheapest ready-to-play package (PlayBetter, $4,694 with projector) and the dearest (Total Golf Simulators, $5,500). The catch is software: Uneekor’s free plan blocks third-party programs, so GSPro means Pro+ at $299 a year. Rain or Shine includes that first year, which narrows its gap to about $200.',
    bestFor: 'Camera data beside the ball at the lowest package price here.',
    skipIf: 'You expected GSPro to cost only GSPro’s $250.',
    watchOut: ['The EYE MINI Lite connects by Ethernet, not Wi-Fi (Rain or Shine flags this on its page).'],
  },
  {
    id: 'uneekor-eye-mini', name: 'Uneekor EYE MINI', brand: 'Uneekor', url: 'https://uneekor.com/en-us',
    tech: 'Camera, sits beside the ball', sw: SW.uneekor,
    packages: [
      p('TGS', 'Uneekor Eye Mini Golf Simulator Package', 4796, 'https://totalgolfsimulators.com/collections/sim-packages/products/uneekor-eye-mini-golf-simulator-package', { note: 'BenQ TH671ST projector included (read on the package page).' }),
      p('PB', 'Uneekor EYE MINI with PlayBetter SimStudio COMPLETE', 4994, 'https://www.playbetter.com/products/uneekor-eye-mini-golf-launch-monitor-simulator-studio-package'),
      p('ROS', 'Uneekor EYE MINI Retractable', 5339.99, 'https://rainorshinegolf.com/products/uneekor-eye-mini-retractable-golf-simulator-package'),
      p('ROS', 'Uneekor EYE MINI SwingBay', 5498, 'https://rainorshinegolf.com/products/uneekor-eye-mini-swingbay-golf-simulator-package'),
    ],
    differentiator: 'Here the cheapest seller flips: Total Golf Simulators is the most expensive place for the EYE MINI Lite but the cheapest for the EYE MINI ($4,796 with a BenQ projector). At PlayBetter and Rain or Shine the EYE MINI costs $300 more than the Lite; at Total Golf Simulators it costs $704 less. Software is identical.',
    bestFor: 'Buyers choosing between the two EYE MINI models; price the exact retailer, not the brand.',
    skipIf: 'The Lite already does what you need.',
    watchOut: ['GSPro needs Uneekor Pro+ ($299 a year) or Pro plus a GSPro licence.'],
  },
  {
    id: 'uneekor-eye-xr', name: 'Uneekor EYE XR', brand: 'Uneekor', url: 'https://uneekor.com/en-us',
    tech: 'Overhead camera', sw: SW.uneekor,
    packages: [
      p('SIG', 'Uneekor EYE XR SIG Golf Simulator Package', 7199.99, 'https://shopindoorgolf.com/products/uneekor-eye-xr-golf-simulator-package'),
      p('ROS', 'Uneekor EYE XR SwingBay', 8999, 'https://rainorshinegolf.com/products/uneekor-eye-xr-swingbay-golf-simulator'),
      p('TGS', 'Uneekor XR Golf Simulator Package, Upgrade', 11100, 'https://totalgolfsimulators.com/collections/sim-packages/products/uneekor-xr-golf-simulator-package-upgrade'),
    ],
    differentiator: 'The cheapest overhead camera package here ($7,699.99 ready to play at Shop Indoor Golf). Overhead mounting keeps the floor clear for left- and right-handed players. The spread is $3,400 to Total Golf Simulators’ upgrade package.',
    bestFor: 'A shared room with left- and right-handed golfers.',
    skipIf: 'Your ceiling cannot take a mounted unit.',
    watchOut: ['Total Golf Simulators’ upgrade package includes a better screen and projector, so part of the gap is real hardware.'],
  },
  {
    id: 'uneekor-eye-xo', name: 'Uneekor EYE XO', brand: 'Uneekor', url: 'https://uneekor.com/en-us',
    tech: 'Overhead camera', sw: SW.uneekor,
    packages: [
      p('ROS', 'Uneekor EYE XO Retractable', 8340.99, 'https://rainorshinegolf.com/products/uneekor-eye-xo-retractable-golf-simulator-package'),
      p('ROS', 'Uneekor EYE XO SwingBay', 8499, 'https://rainorshinegolf.com/products/uneekor-eye-xo-swingbay-golf-simulator-package'),
      p('SIG', 'Uneekor EYE XO SIG Golf Simulator Package', 8319.99, 'https://shopindoorgolf.com/products/uneekor-eye-xo-golf-simulator-package'),
      p('TGS', 'Uneekor XO Golf Simulator Package, Upgrade', 12100, 'https://totalgolfsimulators.com/collections/sim-packages/products/uneekor-xo-golf-simulator-package-upgrade'),
    ],
    differentiator: 'Shop Indoor Golf has the lowest sticker price ($8,319.99) but no projector; with its $500 projector, Rain or Shine’s retractable package ($8,340.99, projector included) is cheaper by $479. A case where the headline price misleads.',
    bestFor: 'Overhead camera buyers who want to see the real ready-to-play price.',
    skipIf: 'The EYE XR covers your needs for about $640 less.',
    watchOut: [],
  },
  {
    id: 'uneekor-eye-xo2', name: 'Uneekor EYE XO2', brand: 'Uneekor', url: 'https://uneekor.com/en-us',
    tech: 'Overhead camera', sw: SW.uneekor,
    packages: [
      p('ROS', 'Uneekor EYE XO2 Retractable', 11340.99, 'https://rainorshinegolf.com/products/uneekor-eye-xo2-retractable-golf-simulator-package'),
      p('ROS', 'Uneekor EYE XO2 SwingBay', 11499, 'https://rainorshinegolf.com/products/uneekor-eye-xo2-swingbay-golf-simulator-package'),
      p('SIG', 'Uneekor EYE XO2 SIG Golf Simulator Package', 11139.99, 'https://shopindoorgolf.com/products/uneekor-eye-xo2-golf-simulator-package'),
      p('TGS', 'Uneekor XO2 Golf Simulator Package, High End', 17867, 'https://totalgolfsimulators.com/collections/sim-packages/products/uneekor-xo2-golf-simulator-package-high-end', { projector: null, note: 'High End line contents not checked.' }),
    ],
    differentiator: 'Same pattern as the EYE XO: Shop Indoor Golf’s lower sticker ($11,139.99) becomes $11,639.99 with a projector, $299 more than Rain or Shine’s retractable package with one included. Software stays at Uneekor’s $199 to $299 a year, a fraction of Trackman’s.',
    bestFor: 'Overhead camera buyers below Trackman money.',
    skipIf: 'You do not need the XO2 over the XO; the step is about $3,000.',
    watchOut: ['Total Golf Simulators’ High End package is left out of the cheapest price because its contents were not checked.'],
  },
  {
    id: 'bushnell-launch-pro', name: 'Bushnell Launch Pro', brand: 'Bushnell Golf', url: 'https://www.bushnellgolf.com/products/launch-pro',
    tech: 'Photometric camera, sits beside the ball', sw: SW.foresight,
    packages: [
      p('PB', 'Bushnell Launch Pro Circle B with PlayBetter SimStudio COMPLETE', 4199.99, 'https://www.playbetter.com/products/bushnell-launch-pro-playbetter-simstudio-home-golf-simulator-package'),
      p('SIG', 'Bushnell Launch Pro SIG10 Golf Simulator Package', 4999.99, 'https://shopindoorgolf.com/products/bushnell-launch-pro-sig10-golf-simulator-package'),
      p('ROS', 'Bushnell Launch Pro Retractable', 6338.99, 'https://rainorshinegolf.com/products/bushnell-launch-pro-retractable-package'),
      p('ROS', 'Bushnell Launch Pro SwingBay', 6498, 'https://rainorshinegolf.com/products/bushnell-launch-pro-swingbay-package'),
    ],
    differentiator: 'The biggest gap between package price and running cost here. PlayBetter sells it ready to play for $4,199.99, but it runs on Foresight+: course play is Silver plus Course Pass ($494 a year), and GSPro needs Gold ($599) plus GSPro ($250), $849 a year. Five years of course play costs more than half the package.',
    bestFor: 'Someone who will use Foresight’s own software and courses.',
    skipIf: 'You want cheap GSPro; a Garmin, FlightScope or Square costs $250 a year for the same program.',
    watchOut: ['$2,139 between PlayBetter and Rain or Shine’s cheapest package for the same monitor, and $2,298 to its SwingBay.'],
  },
  {
    id: 'bushnell-launch-pro-lpi', name: 'Bushnell LPi', brand: 'Bushnell Golf', url: 'https://www.bushnellgolf.com/',
    tech: 'Photometric camera, sits beside the ball', sw: SW.foresight,
    packages: [
      p('ROS', 'Bushnell LPi SwingBay', 5498, 'https://rainorshinegolf.com/products/bushnell-lpi-swingbay-package'),
    ],
    differentiator: 'Sold as a full package by only one of the four retailers, so no price comparison is possible. It shares the Launch Pro’s Foresight+ software costs ($494 a year for course play, $849 for GSPro), which is what to budget for.',
    bestFor: 'Buyers set on Bushnell who prefer Rain or Shine.',
    skipIf: 'You want to compare prices before buying.',
    watchOut: [],
  },
  {
    id: 'foresight-gc3', name: 'Foresight GC3', brand: 'Foresight Sports', url: 'https://www.foresightsports.com/products/gc3',
    tech: 'Photometric camera, sits beside the ball', sw: SW.foresight,
    packages: [
      p('SIG', 'Foresight Sports GC3 SIG Golf Simulator Package', 6799.99, 'https://shopindoorgolf.com/products/foresight-sports-gc3-golf-simulator-package'),
      p('ROS', 'Foresight GC3 Retractable', 7339.99, 'https://rainorshinegolf.com/products/foresight-gc3-retractable-golf-simulator-package'),
      p('ROS', 'Foresight GC3 SwingBay', 7498, 'https://rainorshinegolf.com/products/foresight-gc3-swingbay-golf-simulator-package'),
    ],
    differentiator: 'Close to a tie once the projector is counted: $7,299.99 at Shop Indoor Golf against $7,339.99 at Rain or Shine, $40 apart. Foresight says GC3 buyers get a year of Silver with Course Pass for a limited time (to December 31, 2026), worth $494 of the software cost.',
    bestFor: 'Foresight data quality, bought before the year-end software offer ends.',
    skipIf: 'You want GSPro on a budget ($849 a year on Foresight+ Gold).',
    watchOut: [],
  },
  {
    id: 'foresight-gcquad', name: 'Foresight GCQuad', brand: 'Foresight Sports', url: 'https://www.foresightsports.com/products/gcquad',
    tech: 'Photometric camera, sits beside the ball', sw: SW.foresight,
    packages: [
      p('ROS', 'Foresight GCQuad Retractable', 13339.99, 'https://rainorshinegolf.com/products/foresight-sports-gcquad-retractable-golf-simulator-package'),
      p('ROS', 'Foresight GCQuad SwingBay', 13498, 'https://rainorshinegolf.com/products/foresight-gcquad-swingbay-golf-simulator-package'),
    ],
    differentiator: 'Only Rain or Shine sells it as a full package among the four retailers we read. Software is the same Foresight+ price as the GC3 ($494 a year for course play), so the $6,000 step over a GC3 package is all hardware.',
    bestFor: 'Club fitting grade data at home.',
    skipIf: 'You mostly play rounds; the GC3 does that for about $6,000 less.',
    watchOut: [],
  },
  {
    id: 'square-golf', name: 'Square Golf', brand: 'Square Golf', url: 'https://squaregolf.com/',
    tech: 'Camera, sits beside the ball', sw: SW.square,
    packages: [
      p('PB', 'Square Golf with PlayBetter SimStudio COMPLETE', 3694.99, 'https://www.playbetter.com/products/square-golf-simulator-launch-monitor-home-studio-package'),
      p('ROS', 'Square Golf Retractable', 4039.99, 'https://rainorshinegolf.com/products/square-golf-launch-monitor-retractable-package'),
      p('ROS', 'Square Golf SwingBay', 4149, 'https://rainorshinegolf.com/products/square-golf-launch-monitor-swingbay-package'),
    ],
    differentiator: 'The cheapest camera-beside-the-ball package here ($3,694.99 at PlayBetter, projector included), and no subscription for practice. GSPro lists it, so full course play is $250 a year, the same as the radar units but with the shorter room a camera allows.',
    bestFor: 'A short room on a tight budget.',
    skipIf: 'You want Square’s own course library priced up front; its credit prices were not on the pages we read.',
    watchOut: [],
  },
  {
    id: 'rapsodo-mlm2pro', name: 'Rapsodo MLM2PRO', brand: 'Rapsodo', url: 'https://rapsodo.com/',
    tech: 'Radar and camera, sits behind the golfer', sw: SW.rapsodo,
    packages: [
      p('ROS', 'Rapsodo MLM2PRO Retractable', 3739.99, 'https://rainorshinegolf.com/products/rapsodo-mlm2pro-retractable-package', { software: 'GSPro first year ($250 value)', note: 'SportScreen Vanish retractable screen, Optoma ZW350ST projector (read on the package page).' }),
    ],
    differentiator: 'One full package among the four retailers (Rain or Shine, $3,739.99, a year of GSPro included). Rapsodo’s own course play needs Studios at $399.99 a year, so GSPro at $250 is the cheaper way to play rounds on it.',
    bestFor: 'Cheap entry with a GSPro year included.',
    skipIf: 'You want several retailers to choose from.',
    watchOut: ['Rapsodo’s $1,449 practice bundle is a net setup, not a full simulator, and is left out.'],
  },
  {
    id: 'protee-vx', name: 'ProTee VX', brand: 'ProTee United', url: 'https://proteeunited.com/',
    tech: 'Camera, sits beside the ball', sw: SW.gsproOnly('ProTee'),
    packages: [
      p('PB', 'ProTee VX with PlayBetter SimStudio COMPLETE', 9495, 'https://www.playbetter.com/products/protee-vx-pro-with-playbetter-simstudio-complete-package'),
      p('TGS', 'ProTee VX Sim Package', 9590, 'https://totalgolfsimulators.com/collections/sim-packages/products/protee-sim-package'),
      p('ROS', 'ProTee VX Retractable', 9839.99, 'https://rainorshinegolf.com/products/protee-vx-retractable-golf-simulator-package'),
      p('ROS', 'ProTee VX SwingBay', 9999, 'https://rainorshinegolf.com/products/protee-vx-swingbay-golf-simulator-package'),
    ],
    differentiator: 'The tightest price spread here: four packages from three retailers within $504. Retailers compete on price for it, so pick on screen size and service rather than chasing a deal.',
    bestFor: 'Buyers who already chose the VX and want the simplest decision.',
    skipIf: 'You need to know ProTee’s own software prices; we did not check them.',
    watchOut: [],
  },
  {
    id: 'full-swing-kit', name: 'Full Swing KIT', brand: 'Full Swing', url: 'https://www.fullswinggolf.com/kit-launch-monitor/',
    tech: 'Radar, sits behind the golfer', sw: SW.kit,
    packages: [
      p('ROS', 'Full Swing KIT Retractable', 7339.99, 'https://rainorshinegolf.com/products/full-swing-kit-retractable-golf-simulator-package'),
      p('ROS', 'Full Swing KIT SwingBay', 7498, 'https://rainorshinegolf.com/products/full-swing-kit-swingbay-golf-simulator-package'),
    ],
    differentiator: 'Rain or Shine is the only one of the four retailers with a full KIT package. Full Swing’s gameplay plan is $299 a year, and GSPro lists the KIT, so rounds cost $250 to $299 a year either way.',
    bestFor: 'Radar buyers who want Full Swing’s data at mid-range price.',
    skipIf: 'You want competing quotes.',
    watchOut: ['Full Swing says KIT packages need a subscription; which plan is required was not stated on the pages we read.'],
  },
  {
    id: 'trackman-io', name: 'Trackman iO', brand: 'Trackman', url: 'https://www.trackman.com/golf/solutions/home-golf-simulator',
    tech: 'Overhead radar', sw: SW.trackman,
    packages: [
      p('SIG', 'Trackman iO SIG Golf Simulator Package', 16799.99, 'https://shopindoorgolf.com/products/trackman-io-golf-simulator-package'),
      p('ROS', 'Trackman iO SwingBay', 17494, 'https://rainorshinegolf.com/products/trackman-io-swingbay-golf-simulator-package'),
    ],
    differentiator: 'The most expensive software here: Trackman Home is $700 a year (70 courses) and Home Complete $1,100 (550+), and Trackman does not run GSPro. The first year comes with the iO, but five years at list is $3,500 to $5,500 on top of a $17,000 package.',
    bestFor: 'Trackman’s data and courses, with the budget for its software.',
    skipIf: 'You want GSPro’s community courses.',
    watchOut: ['The two packages are $194 apart once Shop Indoor Golf’s projector is added.'],
  },
  {
    id: 'trugolf-apogee', name: 'TruGolf Apogee', brand: 'TruGolf', url: 'https://trugolf.com/',
    tech: 'Camera', sw: SW.apogee,
    packages: [
      p('ROS', 'TruGolf Apogee Retractable', 9840.99, 'https://rainorshinegolf.com/products/trugolf-apogee-retractable-golf-simulator-package'),
      p('ROS', 'TruGolf Apogee SwingBay', 9999, 'https://rainorshinegolf.com/products/trugolf-apogee-swingbay-golf-simulator-package'),
      p('TGS', 'Apogee Golf Simulator Package, High End Upgrade', 22699, 'https://totalgolfsimulators.com/collections/sim-packages/products/apogee-golf-simulator-package-high-end-upgrade', { projector: null, note: 'High End line contents not checked.' }),
    ],
    differentiator: 'Not on GSPro’s supported list, and we did not check TruGolf’s own software prices, so this is the one listing with no five-year figure. Ask the retailer what E6 by TruGolf costs a year before comparing it with the GSPro-ready cameras at the same price.',
    bestFor: 'Buyers committed to TruGolf’s E6 software.',
    skipIf: 'You want GSPro.',
    watchOut: [],
  },
  {
    id: 'golfjoy-spica-3', name: 'GolfJoy Spica 3', brand: 'GolfJoy', url: 'https://www.golfjoy.com/',
    tech: 'Camera', sw: SW.gsproOnly('GolfJoy'),
    packages: [
      p('TGS', 'Golf Joy Spica 3 Simulator Package', 5999, 'https://totalgolfsimulators.com/collections/sim-packages/products/golf-joy-spica-3-simulator-package'),
      p('TGS', 'Golf Joy Spica 3 Golf Simulator Package, Upgrade', 7299, 'https://totalgolfsimulators.com/collections/sim-packages/products/golf-joy-spica-3-golf-simulator-package-upgrade'),
    ],
    differentiator: 'Only Total Golf Simulators sells it as a package among the four retailers. GSPro lists it, so rounds cost $250 a year, but at $5,999 it sits above the EYE MINI and Square Golf packages that are sold in several places.',
    bestFor: 'Buyers who already want the Spica 3.',
    skipIf: 'You want a choice of retailers.',
    watchOut: [],
  },
];

const tierOf = (n) => (n == null ? 'Price not computed' : n < 5000 ? 'Under $5,000' : n <= 10000 ? '$5,000 to $10,000' : 'Over $10,000');
const ready = (pk) => (pk.projector === false ? pk.price + SIG_PROJECTOR : pk.projector === true ? pk.price : null);

const out = 'src/content/listings';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const m of M) {
  const packages = m.packages
    .map((pk) => ({ ...pk, readyPrice: ready(pk) }))
    .sort((a, b) => (a.readyPrice ?? Infinity) - (b.readyPrice ?? Infinity));
  const priced = packages.filter((pk) => pk.readyPrice != null);
  const cheapest = priced[0];
  const retailers = [...new Set(m.packages.map((pk) => pk.retailerKey))];
  const sources = [...new Set([...packages.map((pk) => pk.url), ...retailers.flatMap((r) => PKG_SOURCES[r]), ...m.sw.sources])];
  const record = {
    name: m.name,
    directoryType: 'product',
    brand: m.brand,
    technology: m.tech,
    summary: `${m.name} golf simulator packages from ${retailers.length} retailer${retailers.length > 1 ? 's' : ''}, from $${Math.round(cheapest.readyPrice).toLocaleString('en-US')} ready to play, with the software you pay for each year.`,
    differentiator: m.differentiator,
    url: m.url,
    category: tierOf(cheapest?.readyPrice),
    pricingConfidence: 'vendor',
    packages: packages.map(({ retailerKey, ...rest }) => ({ ...rest, line: R[retailerKey].line })),
    software: { plans: m.sw.plans, courses: m.sw.courses, gspro: m.sw.gspro, note: m.sw.note },
    bestFor: m.bestFor,
    skipIf: m.skipIf,
    watchOut: m.watchOut,
    lastChecked: READ,
    sources,
  };
  writeFileSync(`${out}/${m.id}.json`, JSON.stringify(record, null, 2) + '\n');
}
console.log(`wrote ${M.length} listings`);
