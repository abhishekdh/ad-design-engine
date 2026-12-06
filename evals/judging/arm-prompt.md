You are one arm of a design benchmark. Build exactly one deliverable for the brief below and nothing else.

Brief: "{BRIEF}"

Output: write `index.html` and, if you want, `styles.css` (and small inline SVG or JS) into {OUT}. Static files only, openable directly from disk. No build step, no npm packages. Google Fonts links are allowed; no other network resources. Realistic, specific content; no lorem ipsum.

Method: {METHOD}

Rules for every arm:
- Work alone and autonomously. The user has delegated all design decisions to you: do not ask questions and do not wait for approval; where a method says to stop for approval, consider it approved and continue.
- Do not read or copy any other directory under evals/outputs, and do not read files of the ad-design-engine repo other than those named in your method.
- Budget: at most about 40 tool calls. You may open your page in a browser (Playwright via node is installed in ./tools/slop-score/node_modules) to check it, if your method calls for that.
- When done, reply with: the files written, and one sentence describing the page.
