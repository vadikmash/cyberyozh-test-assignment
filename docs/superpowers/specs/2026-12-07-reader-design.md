# Margin, a small editorial reader

Render the first 12 JSONPlaceholder posts on the server. Append the next 12 on request, preserving earlier entries on failure. Use a single App Router segment with an exact grammar for /post-{id} and /post-{id}-comments. A missing post or malformed URL returns 404.

Each article links to its discussion. Validate name, email and body before sending a POST to the nested comments resource. Insert confirmed comments at the top and keep them per post in sessionStorage. A failed submission preserves the draft. Explain the tab-local lifetime beside the form.

Use a typographic editorial layout with accessible controls and responsive reading widths. Check routes, error recovery, pagination boundaries, comment isolation and refresh in a real browser. Package the standalone Next.js server in a multi-stage non-root Docker image. Publish from a feature branch with an open PR and a free Docker web service.
