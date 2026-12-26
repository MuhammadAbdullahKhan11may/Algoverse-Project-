/*
 * Background illustrations supplied in homepage/assets/.
 * Each file is byte-identical to its documentation phase image:
 *   asset (1).png = Phase 2  (desktop hero background)    1672 x 941
 *   asset (2).png = Phase 4  (mobile hero background)     1003 x 1568
 *   asset (3).png = Phase 6  (desktop about background)   1672 x 941
 *   asset (4).png = Phase 8  (mobile about background)    1003 x 1568
 *   asset (5).png = Phase 14 (desktop contact background) 1672 x 941
 *   asset (6).png = Phase 16 (mobile contact background)  1024 x 1536
 *
 * Phase 10 and Phase 12 (Features backgrounds) were not supplied.
 * When they are added to assets/, import them below and set
 * backgrounds.features; the Features section switches to the
 * illustrated layout from Phase 9 / Phase 11 automatically.
 */
import heroDesktop from '../assets/asset (1).png';
import heroMobile from '../assets/asset (2).png';
import aboutDesktop from '../assets/asset (3).png';
import aboutMobile from '../assets/asset (4).png';
import contactDesktop from '../assets/asset (5).png';
import contactMobile from '../assets/asset (6).png';

export const backgrounds = {
  hero: {
    desktop: heroDesktop,
    mobile: { src: heroMobile, w: 1003, h: 1568 },
  },
  about: {
    desktop: aboutDesktop,
    mobile: { src: aboutMobile, w: 1003, h: 1568 },
  },
  features: null,
  contact: {
    desktop: contactDesktop,
    mobile: { src: contactMobile, w: 1024, h: 1536 },
  },
};

export const links = {
  app: '/app',
  email: 'abdullahkhan11may@gmail.com',
  linkedin: 'https://www.linkedin.com/in/muhammadabdullahkhan',
  github: '#', // Placeholder: replace with the AlgoVerse GitHub repository URL.
};
