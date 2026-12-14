# Goatmire video archive

The conference recordings live at [video.goatmire.com](https://video.goatmire.com). Each edition has its own programme and design.

## Contributing

What is listed, and in what order, comes from BOLD: every video published in the Goatmire project appears once its publish date has passed, first published first. Use BOLD to publish recordings, set publish dates and change thumbnails. [content/2025.json](content/2025.json) and [content/2026.json](content/2026.json) only add speaker credits, descriptions and readable addresses to those videos, joined by the `uuid` of the video in BOLD; a video they do not mention is still listed, under its BOLD title. Keep existing talk slugs and legacy IDs so shared links continue to work.

The edition pages live in [app/(goatmire)](app/%28goatmire%29), and the shared player, search, and navigation live in [components/goatmire](components/goatmire).

Create a branch and open a pull request against `main`. Vercel builds a preview for review. Merging into `main` deploys the archive to its live domain.

## Running locally

Install Bun, run `bun install --frozen-lockfile`, and set `BOLD_API_KEY` in an untracked `.env.local` file using a Goatmire read key from a maintainer. Run `bun dev` and open [localhost:3000](http://localhost:3000). The hosted environments use credentials configured in the Goatmire Vercel project.
