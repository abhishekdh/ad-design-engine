# Third-party notices

ad-design-engine is MIT licensed. It depends on, but does not include or modify, the packages below.
They are installed from npm by `npm install` in `tools/slop-score` and keep their own licenses.

| Package | Use | License |
| --- | --- | --- |
| playwright | Renders pages for the rendered checks | Apache-2.0 |
| axe-core (optional) | Automated accessibility rules in the a11y gate | MPL-2.0 |

axe-core is injected into the page at run time from the installed package. Its source is not copied
into this repository; if you redistribute a bundle that contains it, the MPL-2.0 terms apply to those
files.

The skill names other tools (Motion, GSAP, three.js, Remotion) only as options an agent may choose for
a project, with their license terms noted in `references/motion.md`. None of them is a dependency.
