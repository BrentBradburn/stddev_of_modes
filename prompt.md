
# basic idea
- The user should be able to experiment with statistical concepts such as mean, median, mode(s), standard deviation, and the shape of a population distribution.
- The user will generate synthetic datasets by manipulating on-screen controls for one or more data modes.
- Each data mode should have obvious controls for quantity, mean, and variance.
- Provide an auto-generate button that creates a new random mode, which the user can subsequently tweak.
- Include live visualizations with mode-colored sample volume, a mode legend, and an overlay for the overall population normal approximation.
- Rather than labeling the mean of modes in the chart, uniquely identify the associated volume of samples by a unique color per mode.
- Provide summary statistics for the full synthetic population and visually mark standard deviation segments on the distribution overlay.

# stylistic notes
- Maintain an engaging, polished visual style inspired by mathematical explainer tools like 3blue1brown, but do not copy their trademark color scheme.
- Keep the interface clean, modern, and easy to read.

# implementation constraints
- Build a standalone client-side web app using only static HTML, CSS, and JavaScript.
- Do not introduce `npm`, `node`, or any external bundling tools.
- Keep changes limited to the workspace in this folder and ensure the app remains self-contained.
