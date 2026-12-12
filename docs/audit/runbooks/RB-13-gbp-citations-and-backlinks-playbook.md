# RB-13: Google Business Profile, Pakistan NAP Citations & White-Hat Backlinks Playbook

**Owner**: Founder / Operations (`super_admin`)
**Last Updated**: 2026-12-12
**Governing Specs**: [Spec 0042](../../specs/0042-post-trip-google-reviews-and-local-authority-kit.md), [Spec 0049](../../specs/0049-gsc-mcp-integration-and-robots-hygiene.md), [Spec 0050](../../specs/0050-ephemeral-flight-canonical-consolidation-and-local-authority-playbook.md)
**Invariants**: `CONST-SEO-01`, `CONST-SEO-04`, `CONST-SEO-06`, `OD-10`, `OD-12`

---

## 0. Canonical Brand & Exact NAP Lock (Never Deviate Even 1 Character)

Use these exact strings across Google Business Profile (GBP), Bing Places, Apple Business Connect, all 20 directories, and all social bios (1-click copy chips also live inside `/admin/settings` → **Local Authority & NAP Kit**):

| Field | Exact Authoritative Value |
| :--- | :--- |
| **Business Name** | `Al Ramlah Travels` (`سفريات الرملة`) |
| **Primary Category** | `Travel Agency` |
| **Secondary Categories** | `Tour Operator`, `Visa Consulting Service` |
| **Street Address** | `Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt` |
| **City / Postal / Country** | `Lahore`, `54810`, `Pakistan` |
| **Coordinates** | `31.53124, 74.40682` |
| **Primary Phone / WhatsApp** | `+92 327 4029701` (`0327 4029701`) |
| **Secondary Phone** | `+92 319 0462638` (`0319 0462638`) |
| **Official Email** | `alramlahtravels@gmail.com` |
| **Official Website** | `https://alramlahtravels.com` |
| **Working Hours** | `Monday to Saturday: 9:00 AM to 8:00 PM PKT` |
| **Google Maps CID** | `https://maps.google.com/maps?cid=3550691218750626388` |
| **Direct Google Review Link** | `https://search.google.com/local/writereview?placeid=ChIJMSIefoEPGTkRVNq64NmWRjE` |
| **Official Social Handles** | Facebook `facebook.com/1292243527316178` · Instagram `@al_ramlah_travels` · YouTube `@alramlahtravels` · TikTok `@alramlahtravels` |

> **Policy Guard (`OD-10`)**: Never buy reviews, never offer discounts or gifts for reviews, never gate reviews by rating, never fabricate review counts or `AggregateRating` markup, and never publish unverified DTS/MORA/IATA/NTN numbers.

---

## Phase 1 (Week 1): GBP Complete Profile Lock & `/admin/settings` Credentials

### 1.1 Publish Official Credentials Privately in `/admin/settings`
- [ ] Log in as `super_admin` at `/admin/settings`.
- [ ] Enter verified **FBR NTN**, **DTS License**, **MORA Enlistment**, and **IATA Code** as each becomes active.
- [ ] Confirm `/about` and JSON-LD `TravelAgency` (`identifier`) reflect only verified numbers (unfilled numbers stay omitted cleanly per `OD-10`).

### 1.2 GBP Categories, Description, Attributes & UTM Links
- [ ] Set **Primary Category** = `Travel Agency`, **Additional Categories** = `Tour Operator`, `Visa Consulting Service`.
- [ ] Paste the exact 750-character business description from `/admin/settings` → **Local Authority & NAP Kit**.
- [ ] Set the GBP **Website URL** to `https://alramlahtravels.com/?utm_source=gbp&utm_medium=organic&utm_campaign=gbp_profile`.
- [ ] Add **Service Areas**: Lahore, Rawalpindi, Islamabad, Karachi, Multan, Sialkot, Faisalabad, Gujranwala, Peshawar.
- [ ] Set **Working Hours** to `Monday–Saturday 9:00 AM – 8:00 PM`, `Sunday: Closed` (or appointment-only), and add Eid/Ramadan holiday hours before each season.

### 1.3 GBP Services & Products Catalog (Links Directly to Evergreen Money Spokes)
Add these 6 GBP Products/Services with original Askari 10 / Haramain photos (no watermarked stock) and exact UTM URLs:

| GBP Service / Product Name | Target Evergreen URL (UTM-Tagged) |
| :--- | :--- |
| **15 Days Umrah Packages from Lahore (LHE)** | `https://alramlahtravels.com/umrah-packages/from-lahore/15-days?utm_source=gbp&utm_medium=organic&utm_campaign=gbp_services` |
| **21 Days Umrah Packages from Islamabad (ISB)** | `https://alramlahtravels.com/umrah-packages/from-islamabad/21-days?utm_source=gbp&utm_medium=organic&utm_campaign=gbp_services` |
| **15 Days Umrah Packages from Karachi (KHI)** | `https://alramlahtravels.com/umrah-packages/from-karachi/15-days?utm_source=gbp&utm_medium=organic&utm_campaign=gbp_services` |
| **Group Air Tickets (Jeddah, Madinah, Riyadh, Dubai)** | `https://alramlahtravels.com/group-tickets?utm_source=gbp&utm_medium=organic&utm_campaign=gbp_services` |
| **Saudi Umrah e-Visa & Visa Bio Processing (PKR)** | `https://alramlahtravels.com/umrah-visa?utm_source=gbp&utm_medium=organic&utm_campaign=gbp_services` |
| **Custom Family & 5-Star Umrah Package Builder** | `https://alramlahtravels.com/custom-umrah?utm_source=gbp&utm_medium=organic&utm_campaign=gbp_services` |

### 1.4 Seed 8 Real Pilgrim Q&As on GBP (Owner Account)
Post and answer these 8 frequently asked questions directly in the GBP Q&A section:
1. *Where is Al Ramlah Travels located in Lahore?* → Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt (5 minutes from Allama Iqbal International Airport).
2. *Do you offer 15-day and 21-day Umrah packages from Lahore, Islamabad, and Karachi?* → Yes, fixed-departure group packages and custom dates from all major Pakistan gateways in transparent PKR.
3. *Are Makkah and Madinah hotels near Masjid al-Haram and Masjid an-Nabawi?* → Yes, we offer verified walking-distance (0m–600m) and 24/7 shuttle properties with exact meter distances listed before booking.
4. *Can I book Umrah Visa Only or Hotels Only without flights?* → Yes, standalone Saudi Umrah e-Visa and custom Hotels-Only/Land-Only bookings are available for Pakistan and overseas families.
5. *Do you provide direct group air tickets from Lahore, Karachi, Islamabad, and Multan?* → Yes, live Umrah and KSA/UAE one-way group fares on Saudia, PIA, Airblue, AirSial, and Fly Jinnah.
6. *How do I get a written quote or verify availability?* → Visit our Askari 10 office, build an itinerary at alramlahtravels.com, or WhatsApp +92 327 4029701.
7. *Do you arrange private GMC/SUV airport transfers and Makkah/Madinah Ziyarat?* → Yes, private Sedan, HiAce, Staria, and GMC Yukon transfers plus guided Ziyarat across Makkah and Madinah.
8. *What documents are required for a Pakistani Umrah Visa?* → Machine-readable passport (6+ months validity), CNIC/B-Form, passport-size white-background photo, and Saudi Visa Bio app fingerprint registration.

---

## Phase 2 (Weeks 1–8): `0 → 50` Honest Google Review Velocity Engine

Real reviews from returning families are the **#1 fastest lever** for entering the Lahore Map Pack (above Organic #1) and building domain-wide trust for non-branded `"umrah packages"` rankings.

- [ ] **Print Desk QR Placard**: Open `/admin/settings` → **Local Authority & NAP Kit** → click **Print Askari 10 Desk QR Placard** (A4/A5) and place it on the reception desk beside passport handovers.
- [ ] **Post-Trip Dossier Outreach (`Spec 0042`)**: After every completed Umrah trip (`approved` dossier), verify the automated `48h–14d` post-return email fired AND click the **1-Click WhatsApp Review Invitation** button inside `/admin/applications/[id]`.
- [ ] **Natural Detail Prompt (Zero Incentives / Zero Star-Gating)**: Invite pilgrims neutrally to mention which city they departed from (e.g., Lahore, Karachi, Islamabad) and which Makkah/Madinah hotel or service stood out — never ask specifically for "5 stars" or offer discounts.
- [ ] **24-Hour Owner Reply SOP**: Reply to **100% of reviews within 24 hours** using natural local keywords (e.g., *"JazakAllah Khair for trusting Al Ramlah Travels in Askari 10, Lahore for your 15-day Umrah package from Lahore..."*).
- [ ] **Weekly GBP Visual & Offer Cadence**:
  - Upload **2 real original photos/week** (Askari 10 office exterior/interior, desk consultations, passport handover moments with pilgrim permission, Makkah/Madinah hotel stays — zero stock photos).
  - Publish **1 GBP Update/Offer Post/week** linking via UTM straight to `/umrah-packages/from-lahore/15-days` or `/group-tickets`.
- [ ] **Milestones**: `10` honest reviews (Week 3) → `25` honest reviews (Week 6) → `50+` honest reviews (Month 3–4).

---

## Phase 3 (Weeks 2–4): 20-Directory Exact NAP Citation Rollout

Submit strictly **5 directories per week** over 4 weeks (using identical character-for-character NAP from Section 0 and `/admin/settings` → **Local Authority & NAP Kit**). Never outsource to automated spam submission gigs.

### Batch 1 — Global Maps, AI Search & Knowledge Graph (Week 2)
1. [ ] **Bing Places for Business** (`bingplaces.com`) — 1-click import from verified GBP; directly feeds Bing Maps & ChatGPT/Copilot local answers.
2. [ ] **Apple Business Connect** (`businessconnect.apple.com`) — verifies Askari 10 pin on Apple Maps, Safari, and iOS WhatsApp previews.
3. [ ] **LinkedIn Official Company Page** (`linkedin.com/company/setup/new/`) — links to `https://alramlahtravels.com`, sets Lahore HQ & exact address.
4. [ ] **Crunchbase Organization Profile** (`crunchbase.com`) — strong Knowledge Graph corroboration with website and social handles.
5. [ ] **Foursquare City Guide** (`foursquare.com`) — syndicates location data across global map aggregators.

### Batch 2 — Official Regulatory & Highest-Authority `.pk` Citations (Week 2–3)
6. [ ] **Department of Tourist Services (DTS) Operator Listing** (`tourism.gov.pk`) — verify listing once DTS license is active.
7. [ ] **Ministry of Religious Affairs (MORA) Portal** (`mora.gov.pk`) — confirm approved Umrah/Hajj operator record when enlisted.
8. [ ] **Lahore Chamber of Commerce & Industry (LCCI)** (`lcci.com.pk`) — `.org.pk` institutional Lahore commercial authority link.
9. [ ] **Travel Agents Association of Pakistan (TAAP)** (`taap.org.pk`) — travel-trade association directory listing.
10. [ ] **Rozee.pk Employer Profile** (`rozee.pk`) — high-authority `.pk` corporate entity corroboration.

### Batch 3 — Core Pakistan Local Business Directories (Week 3)
11. [ ] **Jamals Yellow Pages of Pakistan** (`jamals.com`) — flagship Pakistani commercial directory.
12. [ ] **PakBiz Pakistan Business Directory** (`pakbiz.com`) — Lahore Travel & Tour Operator listing.
13. [ ] **BusinessList.pk** (`businesslist.pk`) — Askari 10 postal code `54810` + website link.
14. [ ] **EnrollBusiness Pakistan** (`pk.enrollbusiness.com`) — fast-indexing Lahore Cantt citation.
15. [ ] **Cylex Pakistan** (`cylex.pk`) — local Pakistani travel agency directory.

### Batch 4 — Travel Trust, Diaspora & Social Entity Alignment (Week 4)
16. [ ] **Pakistan Trade Portal / YP.pk** (`yp.pk`) — `.pk` business listing with Lahore Cantt category.
17. [ ] **Hamariweb Business Directory** (`hamariweb.com`) — high-traffic Pakistani web portal citation.
18. [ ] **Trustpilot Business Profile** (`business.trustpilot.com`) — critical trust signal for UK/US/Canada overseas Pakistani Land-Only families.
19. [ ] **TripAdvisor Tour Operator Listing** (`tripadvisor.com/Owners`) — recognized directly by Google's Travel Knowledge Graph.
20. [ ] **YouTube (`@alramlahtravels`), Facebook, Instagram & TikTok Bio Sync** — verify identical Askari 10 address, `+92 327 4029701`, and `https://alramlahtravels.com` link across all 4 profiles.

---

## Phase 4 (Months 1–4): White-Hat Pakistan Backlink & Branded Search Sprints

Never buy Fiverr/PBN/comment-spam links (guaranteed manual penalty risk in travel YMYL niches). Earn **15–30 genuine, relevant links** + branded search demand using these 4 repeatable sprints:

### Sprint A — YouTube & Content OS Deep-Linking (Weekly, $0)
- [ ] Every YouTube guide, Reel, or Short produced inside `content/` must include the exact matching evergreen spoke URL in the **first 2 lines of the description AND pinned comment**:
  - 15-day Lahore videos → `https://alramlahtravels.com/umrah-packages/from-lahore/15-days?utm_source=youtube&utm_medium=organic_social&utm_campaign=lahore_15d`
  - Visa Bio / packing / Miqat videos → matching `/guides/*` URL (e.g. `/guides/saudi-visa-bio-app-fingerprint-guide-pakistan`, `/guides/lahore-airport-ihram-and-airborne-miqat-yalamlam-guide`).
- [ ] Say **"Search Al Ramlah Travels on Google"** verbally in video outros — branded searches lift non-branded `"umrah packages"` rankings across Google.

### Sprint B — Linkable Utility Assets (Monthly)
- [ ] Promote your highest-value non-sales guides that bloggers, WhatsApp groups, and community pages naturally cite:
  - `/guides/saudi-visa-bio-app-fingerprint-guide-pakistan` (already ranking top 5–12!)
  - `/guides/lahore-airport-ihram-and-airborne-miqat-yalamlam-guide` (already getting clicks at pos `2.3`!)
  - `/guides/family-umrah-with-kids-and-infants-packing-and-bed-rules` (already pos `6.5`!)
  - `/hotels/makkah` & `/hotels/madinah` verified Haram distance guides (`94` hotels).

### Sprint C — Local Lahore / Cantt / Askari 10 Community & Partner Links
- [ ] Ask existing corporate partners, Askari 10 / DHA community groups, Islamic educational institutions, and local Umrah orientation seminar hosts to list `Al Ramlah Travels` with a link to `https://alramlahtravels.com/guides/15-days-umrah-from-lahore-itinerary-and-cost-guide` or `/umrah-packages/from-lahore`.
- [ ] Offer a free **"Pre-Departure Umrah Orientation & Saudi Visa Bio Clinic"** at Askari 10 / local mosques — event announcements on Facebook/local blogs earn authentic Lahore mentions and branded searches.

### Sprint D — Pakistani Travel & Diaspora Editorial Outreach
- [ ] Pitch data-backed seasonal guides (e.g., *"Ramadan 2027 Umrah Flight & Hotel Distance Breakdown from Lahore, Karachi & Islamabad"*, *"Pakistan Umrah Visa Bio Step-by-Step Troubleshooting"*) to reputable Pakistani tech/lifestyle/travel publishers and overseas Pakistani UK/Canada community blogs.
- [ ] Track referring domains, branded impressions (`al ramlah`), and evergreen spoke positions (`/umrah-packages/from-lahore/15-days`, `/from-karachi/15-days`, `/from-islamabad/21-days`) weekly using `gsc` MCP (`RB-12` Playbook 3.1).
