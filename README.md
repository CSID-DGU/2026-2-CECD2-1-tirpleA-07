# 2026-2-CECD2-1-tirpleA-07

## Description

> This is the repository for Team TripleA, Class 01, in Dongguk University's Capstone Design 2 course (Fall 2026).
>
> Continued from [2026-1-CECD1-3-tripleA-07](https://github.com/CSID-DGU/2026-1-CECD1-3-tripleA-07) (Capstone Design 1, Spring 2026).
>
> **Trip-A: Travel Product Ad Automation System** — an AI-powered marketing automation service for travel agency e-commerce products.

When a travel agency registers a travel product or lowers its price, the system uses AI to automatically create SNS ad copy (and an ad image, if enabled), reviews it, and publishes it to a Facebook Page. The ad manager only manages products in the web admin screen; ad generation, review, and publishing happen automatically, and progress and review results can be checked on the same screen.

## Demo Website

> Web Demo : https://2026-1-cecd-1-3-triple-a-07.vercel.app
>
> ※ To ensure stable operation and maintenance of the service, data may be deleted or server access may be restricted without prior notice.

## Table of Contents

- [Main Features](#main-features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Getting Started](#getting-started)
- [How to Use](#how-to-use)
- [Notice](#notice)
- [Reference](#reference)

## Main Features

- **Travel product management** — list view, search, sort, register, edit
- **Automatic ads** — a `NEW` ad is generated when a product is registered, and a `DISCOUNT` ad when its sale price is lowered
- **Ad copy generation (Marketing Agent)** — title, body, CTA, and hashtags, generated with few-shot prompting and RAG over similar past ads
- **Ad image generation** — an ad image based on the product photo; when several image models are configured, AI picks the best candidate
- **AI review (Review Agent)** — reviews the copy and image with 5 votes (Chain-of-Thought + Self-Consistency); minor copy issues are fixed and passed
- **Automatic publishing** — ads that pass review are posted to a Facebook Page (as a photo post if there is an image)
- **Failure handling** — per-stage automatic retries (1 initial attempt + 3 retries), recovery of interrupted ads, duplicate-post check before republishing, manual retry from the screen
- **Notifications** — progress updates to Discord
- **Ad pipeline view** — in-progress, completed, rejected, and failed ads with progress stages and review grounds (problem phrases and reasons)

## Tech Stack

| Component | Role | Version |
| --- | --- | --- |
| **Client** | Web admin screen for ad managers | Next.js 16.2.4, React 19.2.4, TypeScript, Tailwind CSS (Node 22) |
| **API server** | Product management, ad event processing, publishing, retry and recovery, image serving | Java 21, Spring Boot 3.5.14, Hibernate, Swagger (springdoc 2.8.16) |
| **Agent server** | Copy and image generation, copy and image review | Python 3.11.2, FastAPI 0.136.1, OpenAI SDK 2.37.0 |
| **Database** | Products, ad events and attempt history, published posts, similar ad examples (vector search) | Oracle AI Database 26ai |
| **External integrations** | Publishing, copy generation/review and image selection (VLM), image generation, notifications | Facebook Graph API, Grok 4.3 (OCI Generative AI), gpt-image / seedream (Dongguk University gateway), Discord Webhook |
| **Runtime** | Server runtime, build and deployment | Oracle Linux 9.7, Docker 29.5.2, Docker Compose 5.1.4, Jenkins |

### Agent

<div align=center>
  <img src="https://img.shields.io/badge/python-3776AB?style=for-the-badge&logo=python&logoColor=white">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white">
  <img src="https://img.shields.io/badge/Oracle-F80000?style=for-the-badge&logo=oracle&logoColor=white">
  <br>

  <img src="https://img.shields.io/badge/swagger-85EA2D?style=for-the-badge&logo=swagger&logoColor=black">
  <img src="https://img.shields.io/badge/docker-2496ED?style=for-the-badge&logo=docker&logoColor=white">
  <img src="https://img.shields.io/badge/openai-74aa9c?style=for-the-badge&logo=openai&logoColor=white">
</div>

### API

<div align=center>
  <img src="https://img.shields.io/badge/java-007396?style=for-the-badge&logo=java&logoColor=white">
  <img src="https://img.shields.io/badge/spring boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white">
  <img src="https://img.shields.io/badge/hibernate-59666C?style=for-the-badge&logo=hibernate&logoColor=white">
  <br>

  <img src="https://img.shields.io/badge/Oracle-F80000?style=for-the-badge&logo=oracle&logoColor=white">
  <img src="https://img.shields.io/badge/swagger-85EA2D?style=for-the-badge&logo=swagger&logoColor=black">
  <img src="https://img.shields.io/badge/docker-2496ED?style=for-the-badge&logo=docker&logoColor=white">
  <br>
</div>

### Frontend

<div align=center>
  <img src="https://img.shields.io/badge/typescript-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
  <img src="https://img.shields.io/badge/nextjs-000000?style=for-the-badge&logo=next.js&logoColor=white">
  <img src="https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white">
  <img src="https://img.shields.io/badge/vercel-000000?style=for-the-badge&logo=vercel&logoColor=white">
  <br>
</div>

### DevOps

<div align=center>
  <img src="https://img.shields.io/badge/jenkins-D24939?style=for-the-badge&logo=jenkins&logoColor=white">
  <img src="https://img.shields.io/badge/docker-2496ED?style=for-the-badge&logo=docker&logoColor=white">
  <img src="https://img.shields.io/badge/oracle cloud-F80000?style=for-the-badge&logo=oracle&logoColor=white">
  <img src="https://img.shields.io/badge/discord-5865F2?style=for-the-badge&logo=discord&logoColor=white">
</div>

## System Architecture

<img width="1299" height="629" alt="architecture" src="https://github.com/user-attachments/assets/04af882a-6e02-4d4f-9285-a7016770690f" />


### Processing Flow

1. When the manager registers a product or lowers its price, the API saves an ad event in the **In Progress** state.
2. The API requests ad generation from the Agent (waiting up to 120 seconds for a response).
3. The Agent generates the copy (and the image at the same time, if image generation is enabled), then reviews the copy and image with 5 votes.
4. If the review passes, the API publishes to Facebook and changes the ad to **Completed**. If rejected, it is not published and is changed to **Rejected**.
5. If generation or publishing fails, each stage is retried automatically up to 3 times; if all attempts fail, the ad is changed to **Failed**. Ads stopped by a server halt are picked up every minute by the recovery scheduler.
6. The result of each stage is sent to Discord.

### Project Structure

```
.
├── agent/               # AI Agent server (FastAPI) - Marketing Agent, Review Agent
├── api/                 # API server (Spring Boot) - products, ad events, publishing, recovery
├── client/              # Web admin screen (Next.js)
├── wallet/              # Oracle DB wallet files (not committed)
└── docker-compose.yml
```

## Getting Started

> General users only need a web browser. This section is for server operators.

### Services

| Service | Address / Port |
| --- | --- |
| API | `8080` (Swagger: `/swagger-ui/index.html`) |
| Agent | `8000` (internal only, Swagger: `/docs`) |
| Client | https://2026-1-cecd-1-3-triple-a-07.vercel.app (`3000` for local development) |

### Environment Variables

Values are private and set in `.env` files. **Do not commit API keys or tokens.**

| Variable | Location | Description |
| --- | --- | --- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | `api/.env` | Database connection information |
| `FACEBOOK_API_URL`, `FACEBOOK_PAGE_ID`, `FACEBOOK_TOKEN` | `api/.env` | Facebook Page to publish ads to, and its access token |
| `DISCORD_API_URL` | `api/.env`, `agent/.env` | Discord Webhook URL for notifications |
| `AI_ENDPOINT`, `AI_API_KEY`, `AI_MODEL` | `agent/.env` | Endpoint, key, and model of the AI model used for copy generation and review |
| `DB_USER`, `DB_PASSWORD`, `DB_DSN`, `DB_CONFIG_DIR`, `DB_WALLET_LOCATION`, `DB_WALLET_PASSWORD` | `agent/.env` | Database connection information and wallet location |
| `GATEWAY_API_KEY` | `agent/.env` | Image generation gateway key |
| `IMAGE_GENERATION_ENABLED` | `agent/.env` | Whether to generate ad images (default `false`) |
| `IMAGE_MODELS` | `agent/.env` | Image model(s); comma-separated models are all called and one result is selected |
| `IMAGE_QUALITY` | `agent/.env` | Quality of generated images (default `low`) |
| `NEXT_PUBLIC_API_BASE_URL` | `client` | API server address called by the web screen |

Automatic retry and recovery behavior can be changed in `api`'s `application.properties`:

| Setting | Default | Meaning |
| --- | --- | --- |
| `ad.recovery.enabled` | `true` | Whether automatic retry and recovery are enabled |
| `ad.recovery.interval` | `1m` | Interval at which the recovery scheduler checks ads |
| `ad.recovery.stale-after` | `5m` | Ads stalled longer than this are treated as recovery targets |
| `ad.recovery.max-auto-retries` | `3` | Number of automatic retries per stage (excluding the initial attempt) |
| `ad.recovery.publish-retry-enabled` | `true` | Whether automatic publishing retry is enabled (checks for an existing post first) |
| `ad.recovery.publish-check-delay` | `5m` | Wait after a publishing failure before the next attempt |
| `ad.recovery.batch-size` | `20` | Maximum number of ads recovered per cycle |

### Build & Run

1. Clone the repository.
2. Create `api/.env` and `agent/.env` with the variables above, and place the DB wallet files in `wallet/`.
3. Build and run:

   ```bash
   sudo docker compose up -d --build
   ```

4. The API runs on `8080` and the Agent on `8000` inside the container. Images are stored in the shared volume `ad-images`.

### CI/CD (Jenkins)

When a PR is opened, only the changed services are checked — `api`: Checkstyle, build, and tests; `agent`: image build, ruff, and syntax checks. When merged into `main`, after an approval step ("Deploy?"), only the affected service is rebuilt and restarted on the production server. `api` and `agent` share a deployment lock, so they are never deployed at the same time.

## How to Use

### My Products

View, search, sort, register, and edit travel products. Registering a product or lowering its sale price creates an ad automatically.

<img width="1299" height="732" alt="my-products" src="https://github.com/user-attachments/assets/893271a6-0a9c-4b16-a18c-8cea3ec761bf" />


Clicking a row opens the product detail panel on the right. Sort options: most recently registered, price low/high, alphabetical, quantity.

<img width="1299" height="732" alt="product-detail" src="https://github.com/user-attachments/assets/b6f6d7a5-e8cb-46cc-896a-b09f6e70375b" />


| Field | Rule |
| --- | --- |
| Product name | Required, up to 225 characters |
| Category | Optional |
| Quantity | Integer of 0 or more |
| Product description | Up to 1,500 characters |
| List price | 1 or more |
| Discount rate | If entered, the sale price is calculated automatically (0–100%) |
| Sale price | Not more than the list price |
| Media (image URL) | Optional, `http://` or `https://`; a preview is shown |

Click **Edit Product Info** in the detail panel to edit. A `DISCOUNT` ad is generated only when the sale price becomes lower than before.

<img width="1299" height="732" alt="edit-product" src="https://github.com/user-attachments/assets/70119a65-d14d-41a2-bbc6-7ed87914859a" />


### Automatic Ad Generation and Publishing

1. **Copy generation** — title, body, CTA, and hashtags; the mood of the product photo is reflected in the body.
2. **Image generation** (if enabled) — keeps the scenery and composition of the product photo while changing its mood; no text, logos, or human faces. With multiple models, AI scores candidates on fidelity, ad effectiveness, and naturalness.
3. **Review** — AI judges the copy and image 5 times. Copy is checked for negative-event dates/words, hate speech, exaggeration, profanity, and corporate-identity conflicts; the image for rule violations and consistency with the product photo and copy.
4. **Decision** — if any of the 5 judgments rejects, the ad is rejected. Minor copy issues are fixed and passed; a single image violation results in rejection.
5. **Publishing** — passed ads are posted to the Facebook Page (as a photo post if there is an image).

### Ad Pipeline

Shows all ads — in progress, completed, rejected, and failed. Filter by status tabs; the list refreshes every 5 seconds while ads are in progress.

<img width="1299" height="732" alt="ad-pipeline" src="https://github.com/user-attachments/assets/7937aafd-595e-44f8-9b2a-5513c626dd24" />


<img width="1199" height="469" alt="ad-status-transitions" src="https://github.com/user-attachments/assets/42dad909-b9a6-4c0f-b397-1069cf9d57c6" />


| Status | Meaning |
| --- | --- |
| **In Progress** | Being generated, reviewed, or published (including ads waiting for an automatic retry) |
| **Completed** | Passed review and published to the Facebook Page |
| **Rejected** | Rejected by the AI review and not published |
| **Failed** | All automatic retries exhausted; can be reprocessed manually |

The detail panel shows each stage — *Event Detection → Ad Generation and Review → Publishing* — with its completion time, and a Facebook post card for published ads.

<img width="1299" height="732" alt="ad-progress" src="https://github.com/user-attachments/assets/8064a24c-5fd1-4380-96fb-eac98f94f31a" />


For rejected ads, problematic phrases are highlighted and numbered, and the **Issues found** list explains each reason.

<img width="1299" height="732" alt="rejected-ad" src="https://github.com/user-attachments/assets/6a443b5d-969d-49c3-8670-c978d73ea103" />


> The ad above is for a test product created on purpose to demonstrate how the review works.

The **Ad history** section of the product detail panel lists the ads created for that product by date.

<img width="1299" height="732" alt="product-ad-history" src="https://github.com/user-attachments/assets/d0e0f108-da6a-48c8-9ec9-9d1fd3092ca8" />


### Discord Notifications

Ad processing steps are also sent to the operator's Discord channel.

| Notification | When sent |
| --- | --- |
| 🚀 Agent Generation Started | When ad generation starts |
| 🖼️ Image Selected / Image Generation Failed | After image selection / on image failure (only when image generation is enabled) |
| ✨ Marketing Content Generated | After copy is generated |
| 🔍 Content Reviewed | After review (decision, reason, problematic items) |
| 📢 SNS Publishing Completed | When Facebook publishing completes |
| 🚨 Content Rejected | When review rejects the ad |
| ❌ Advertisement Failed | When the ad still fails after all automatic retries |

<img width="999" height="732" alt="discord-notifications" src="https://github.com/user-attachments/assets/a8befcb9-2804-4ed4-8477-c0738681676e" />


### (Operator) Reprocessing Failed Ads

Only ads in the **Failed** state can be retried. Open the ad in the **Failed** tab, expand the failed stage in **Progress**, check the reason, and click **Retry**. If approved copy already exists, processing restarts from publishing; otherwise from ad generation.

- After a publishing failure, retry is available only after 5 minutes, to prevent duplicate posts.
- Before republishing, the system checks whether a post already exists on the Facebook Page.

<img width="579" height="991" alt="failed-ad-retry" src="https://github.com/user-attachments/assets/c60fc67b-470b-4ba0-a27a-9cbd56a21d32" />


## Notice

- The AI review is a first-pass check and does not replace legal review. Passed ads are published immediately without human confirmation.
- Image generation is OFF by default, and each call incurs a cost. Generated images may differ from the product, and Korean text in them may be inaccurate.
- Product images must be public `http`/`https` addresses of 30 MB or less.
- The review does not know the publishing date or recent events, so ads that coincide with specific anniversaries may not be filtered out unless the copy contains a date.
- Normal images may be rejected (3 of 18 normal images were rejected in our internal evaluation).
- There is no user login in the current version. Do not share the access address externally.
- Deleting products is not supported in the web screen.

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| Ad stays **In Progress** for a long time | Stalled ads resume automatically after 5 minutes. If "Retry N" is shown, an automatic retry is in progress. |
| Ad is **Failed** | Check the failed stage and reason in Progress, then retry. |
| **Retry** button is disabled | 5 minutes have not passed since the publishing failure. |
| Product edited but no ad created | A discount ad is created only when the sale price becomes lower. |
| Ad has no image | (Operator) Check `IMAGE_GENERATION_ENABLED` and `GATEWAY_API_KEY`, and the product image URL. See the "Image Generation Failed" Discord notification. |
| Publishing keeps failing | (Operator) Check `FACEBOOK_PAGE_ID` and `FACEBOOK_TOKEN` and that the token has not expired. |
| Discord notifications do not arrive | (Operator) Check `DISCORD_API_URL`. Ad processing continues regardless. |
| "Failed to load the ad list" | (Operator) Check that the API server is running and `NEXT_PUBLIC_API_BASE_URL` is correct. |

## Reference

- Project repository: https://github.com/CSID-DGU/2026-2-CECD2-1-tirpleA-07
- Web demo: https://2026-1-cecd-1-3-triple-a-07.vercel.app
- [Facebook Graph API documentation](https://developers.facebook.com/docs/graph-api)
- [Discord Webhook documentation](https://discord.com/developers/docs/resources/webhook)
