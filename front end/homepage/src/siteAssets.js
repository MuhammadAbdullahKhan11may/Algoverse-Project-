/*
 * Background illustrations in homepage/assets/ (copies of the images in Theme/screenshots/):
 *   01-homepage-new-theme.png                   desktop hero     1672 x 941
 *   09-mobile-homepage-new-theme.png            mobile hero      1003 x 1568
 *   02-homepage-about-new-theme.png             desktop about    1671 x 941
 *   09-mobile-homepage-about-me-new-theme.png   mobile about     1003 x 1568
 *   04-homepage-contact-new-theme.png           desktop contact  1671 x 941
 *   04-mobile-homepage-contact-new-theme.png    mobile contact   1024 x 1536
 *
 * No Features backgrounds were supplied. When they are added to assets/,
 * import them below and set backgrounds.features; the Features section
 * switches to its illustrated layout automatically.
 */
import heroDesktop from '../assets/01-homepage-new-theme.png';
import heroMobile from '../assets/09-mobile-homepage-new-theme.png';
import aboutDesktop from '../assets/02-homepage-about-new-theme.png';
import aboutMobile from '../assets/09-mobile-homepage-about-me-new-theme.png';
import contactDesktop from '../assets/04-homepage-contact-new-theme.png';
import contactMobile from '../assets/04-mobile-homepage-contact-new-theme.png';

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
