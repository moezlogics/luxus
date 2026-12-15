/**
 * Idempotent CMS seed: safe to run on production any number of times.
 *
 *   npx tsx prisma/seed-cms.ts
 *
 * - Creates the About / Privacy / Terms pages (only if they do not exist).
 * - Moves the old hard-coded next.config.js redirects into the Redirect table.
 * - Imports the four Google reviews that were hard-coded on the homepage.
 * - Fills missing page titles/descriptions (English + Arabic) for static pages.
 *
 * Existing rows are never overwritten, except that an empty Arabic block on a
 * metadata row is filled in.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SITE = "Luxus Car Rental";

// ---------------------------------------------------------------- pages

const ABOUT_EN = `
<p>${SITE} is a Dubai car rental company. We rent luxury, sports, SUV and everyday cars directly to our customers: no marketplace, no middleman, one team from your first message to the moment you hand the keys back.</p>
<h2>What we rent</h2>
<p>Our fleet runs from the Lamborghini Huracán, Rolls-Royce Ghost, Bentley Continental and Mercedes-AMG G 63 to the Nissan Patrol, Cadillac Escalade and Hyundai Staria for groups, and practical cars such as the Kia K5, Nissan Sentra and Hyundai Elantra for everyday driving. Every car on this website is a car we can hand over, with real photos and the actual daily, weekly and monthly price.</p>
<h2>How renting with us works</h2>
<ul>
<li><strong>Self-drive or with a chauffeur.</strong> Most cars can be booked with a professional driver for airport transfers, business days and events.</li>
<li><strong>Daily, weekly and monthly rentals.</strong> Longer rentals cost less per day.</li>
<li><strong>Delivery.</strong> We bring the car to your hotel, home or the airport in Dubai.</li>
<li><strong>Simple paperwork.</strong> A passport and a valid driving licence are enough for most cars.</li>
<li><strong>Support around the clock.</strong> Customer support and roadside assistance are available 24/7.</li>
</ul>
<h2>Talk to a person</h2>
<p>Bookings are handled over WhatsApp or a phone call, so you get an answer from someone who knows the cars, not a form that goes nowhere. Send us the car and the dates and we will confirm availability and the final price.</p>
`.trim();

const ABOUT_AR = `
<p>لوكسس لتأجير السيارات شركة لتأجير السيارات في دبي. نؤجّر السيارات الفاخرة والرياضية وسيارات الدفع الرباعي والسيارات اليومية مباشرة لعملائنا، بدون وسيط، وبفريق واحد يرافقك من أول رسالة حتى تسليم المفتاح.</p>
<h2>ماذا نؤجّر</h2>
<p>يضم أسطولنا لامبورغيني هوراكان ورولز رويس غوست وبنتلي كونتيننتال ومرسيدس AMG G 63، إلى جانب نيسان باترول وكاديلاك إسكاليد وهيونداي ستاريا للمجموعات، وسيارات عملية مثل كيا K5 ونيسان سنترا وهيونداي إلنترا للاستخدام اليومي. كل سيارة على هذا الموقع متاحة فعلاً لدينا، بصور حقيقية وبالسعر الفعلي اليومي والأسبوعي والشهري.</p>
<h2>كيف يتم الإيجار</h2>
<ul>
<li><strong>قيادة ذاتية أو مع سائق.</strong> يمكن حجز معظم السيارات مع سائق محترف للتنقل من وإلى المطار وأيام العمل والمناسبات.</li>
<li><strong>إيجار يومي وأسبوعي وشهري.</strong> كلما طالت مدة الإيجار انخفضت التكلفة اليومية.</li>
<li><strong>التوصيل.</strong> نوصل السيارة إلى فندقك أو منزلك أو المطار داخل دبي.</li>
<li><strong>إجراءات بسيطة.</strong> يكفي جواز السفر ورخصة قيادة سارية لمعظم السيارات.</li>
<li><strong>دعم على مدار الساعة.</strong> خدمة العملاء والمساعدة على الطريق متاحة 24/7.</li>
</ul>
<h2>تحدّث مع شخص حقيقي</h2>
<p>تتم الحجوزات عبر واتساب أو الهاتف، لتحصل على رد من شخص يعرف السيارات. أرسل لنا السيارة والتواريخ وسنؤكد التوفر والسعر النهائي.</p>
`.trim();

const PRIVACY_EN = `
<p>This policy explains what personal information ${SITE} ("we") collects through luxuscarrental.com, why we collect it and what choices you have. It applies to this website and to booking enquiries you send us by WhatsApp, phone or email.</p>
<h2>Information we collect</h2>
<ul>
<li><strong>Enquiries you send us.</strong> When you use a booking or contact form we receive your name, phone number and, if you add them, your email address, rental dates, the car you are interested in and your message.</li>
<li><strong>Messages and calls.</strong> If you contact us on WhatsApp or by phone, we see the number and the details you share with us.</li>
<li><strong>Booking documents.</strong> To hand over a car we need to see your passport or Emirates ID and your driving licence, as required for car rental in the UAE.</li>
<li><strong>Website usage.</strong> If analytics are enabled we use Google Analytics to understand which pages are visited and how the site performs. It uses cookies and collects information such as pages viewed, device type and approximate location. We do not use it to identify you personally.</li>
<li><strong>Technical data.</strong> To block spam, the website stores a one-way hash of the IP address that submitted a form. Your language and currency choice are stored in your own browser.</li>
</ul>
<h2>How we use it</h2>
<ul>
<li>To answer your enquiry, confirm availability and prices, and arrange your rental and delivery.</li>
<li>To meet our legal obligations, including traffic fine, Salik and police requirements that apply to rental companies in the UAE.</li>
<li>To improve the website.</li>
</ul>
<p>We do not sell your personal information and we do not use it for third-party advertising.</p>
<h2>Who we share it with</h2>
<p>Only with those who need it to provide your rental: our staff and drivers, insurance and deposit-protection providers you choose, and UAE authorities when the law requires it. Messages sent on WhatsApp are also subject to WhatsApp's own privacy policy.</p>
<h2>How long we keep it</h2>
<p>Enquiries that do not become a booking are deleted when they are no longer needed. Rental records are kept for as long as UAE law requires for accounting, insurance and traffic-fine purposes.</p>
<h2>Your rights</h2>
<p>Under the UAE Personal Data Protection Law you can ask us for a copy of the personal information we hold about you, ask us to correct it, or ask us to delete it where we are not required to keep it. Email us and we will reply within 30 days.</p>
<h2>Cookies</h2>
<p>The site sets a language cookie so it remembers whether you chose English or Arabic. Google Analytics, when enabled, sets its own cookies; you can block them in your browser settings without affecting how the site works.</p>
<h2>Contact</h2>
<p>Questions about this policy can be sent to <a href="mailto:info@luxuscarrental.com">info@luxuscarrental.com</a>.</p>
`.trim();

const TERMS_EN = `
<p>These terms summarise the conditions that apply when you rent a car from ${SITE}. The rental agreement you sign at hand-over is the binding contract and contains the full terms for your specific car.</p>
<h2>Who can rent</h2>
<ul>
<li>Drivers must meet the minimum age for the selected car and hold a valid driving licence. Visitors need a licence accepted in the UAE (an international driving permit where required); residents need a UAE licence.</li>
<li>You will need your passport (or Emirates ID for residents) and driving licence at hand-over.</li>
</ul>
<h2>Prices</h2>
<ul>
<li>Prices on the website are in UAE dirhams per rental period (day, week or month). USD amounts are shown for reference only.</li>
<li>Your final price is confirmed in writing (WhatsApp or email) before the booking is fixed.</li>
<li>Weekly and monthly prices apply to continuous rentals of that length.</li>
</ul>
<h2>Security deposit</h2>
<p>A security deposit is required before hand-over. Depending on the car you can choose a refundable deposit, returned after the rental is closed and any traffic fines and Salik charges have been checked, or a smaller non-refundable deposit-waiver arranged through a third-party provider. The amount and the refund period for your car are confirmed when you book.</p>
<h2>Mileage</h2>
<p>Each car includes a daily mileage allowance (shown on the car's page, usually 250 km per day). Kilometres above the allowance are charged at the rate shown on the car's page.</p>
<h2>Insurance</h2>
<p>Basic insurance is included in the rental price. Full cover can be added on request. Damage caused while driving under the influence, by an unauthorised driver, or through a breach of the rental agreement is not covered.</p>
<h2>Traffic fines, Salik and tolls</h2>
<p>Traffic fines, Salik road-toll charges and parking fees incurred during the rental are your responsibility and are charged to you with any administration fee stated in the rental agreement.</p>
<h2>Delivery and return</h2>
<p>We can deliver and collect the car in Dubai. Delivery points and any delivery charge are agreed when you book. Please return the car on time, in the condition you received it; late returns may be charged as an extra day.</p>
<h2>Chauffeur service</h2>
<p>When you book a car with a driver, the price includes the driver for the agreed hours. Extra hours and destinations outside Dubai are agreed in advance.</p>
<h2>Changes and cancellations</h2>
<p>Changes and cancellations depend on the car and the booking dates. The conditions for your booking are confirmed in writing before you pay.</p>
<h2>Contact</h2>
<p>If anything is unclear, message us before you book. We would rather answer a question than have a misunderstanding at hand-over.</p>
`.trim();

const TERMS_OF_USE_EN = `
<p>By using luxuscarrental.com you agree to these terms.</p>
<h2>Information on this website</h2>
<p>We keep car details, photos and prices up to date, but availability and prices can change. A booking is only confirmed when we confirm it to you in writing. Photos show the actual cars in our fleet; colour and trim can vary between cars of the same model.</p>
<h2>Using the website</h2>
<ul>
<li>Do not use the site for unlawful purposes, to send spam through our forms, or to try to access the admin area or interfere with the site.</li>
<li>Do not copy our photos or texts for use on other websites without written permission.</li>
</ul>
<h2>Links to other services</h2>
<p>The site links to WhatsApp, Google Maps and social networks. Those services have their own terms and privacy policies.</p>
<h2>Liability</h2>
<p>The website is provided as is. We are not liable for losses caused by temporary unavailability of the site or by reliance on information that was later corrected.</p>
<h2>Law</h2>
<p>These terms are governed by the laws of the Emirate of Dubai and the federal laws of the UAE.</p>
`.trim();

const SYSTEM_PAGES = [
  {
    systemKey: "about",
    slug: "about-us",
    title: "About Luxus Car Rental",
    excerpt: "A Dubai car rental company renting luxury, sports, SUV and everyday cars directly, with or without a chauffeur.",
    content: ABOUT_EN,
    seo_title: "About Us – Dubai Car Rental Company",
    seo_description:
      "Luxus Car Rental is a Dubai car rental company offering luxury, sports, SUV and family cars, self-drive or with a chauffeur, with delivery and 24/7 support.",
    translations: {
      ar: {
        title: "عن لوكسس لتأجير السيارات",
        excerpt: "شركة لتأجير السيارات في دبي تؤجّر السيارات الفاخرة والرياضية والعائلية مباشرة، مع سائق أو بدونه.",
        content: ABOUT_AR,
        seo_title: "من نحن – شركة تأجير سيارات في دبي",
        seo_description:
          "لوكسس لتأجير السيارات شركة في دبي توفر السيارات الفاخرة والرياضية وسيارات الدفع الرباعي والعائلية، بقيادة ذاتية أو مع سائق، مع التوصيل ودعم على مدار الساعة.",
      },
    },
  },
  {
    systemKey: "privacy-policy",
    slug: "privacy-policy",
    title: "Privacy Policy",
    excerpt: "What personal information we collect, why, and the choices you have.",
    content: PRIVACY_EN,
    seo_title: "Privacy Policy",
    seo_description: "How Luxus Car Rental collects, uses and protects personal information from website enquiries, WhatsApp messages and rentals.",
    translations: {},
  },
  {
    systemKey: "terms-conditions",
    slug: "terms-conditions",
    title: "Rental Terms & Conditions",
    excerpt: "Deposits, mileage, insurance, fines and delivery: the conditions that apply when you rent a car from us.",
    content: TERMS_EN,
    seo_title: "Rental Terms & Conditions",
    seo_description: "Car rental terms at Luxus Car Rental Dubai: documents, security deposit options, mileage, insurance, Salik and fines, delivery and chauffeur service.",
    translations: {},
  },
  {
    systemKey: "terms-of-use",
    slug: "terms-of-use",
    title: "Terms of Use",
    excerpt: "The rules for using the luxuscarrental.com website.",
    content: TERMS_OF_USE_EN,
    seo_title: "Website Terms of Use",
    seo_description: "Terms for using the Luxus Car Rental website, including price accuracy, acceptable use and governing law.",
    translations: {},
  },
];

// ------------------------------------------------------------ redirects

const LEGACY_REDIRECTS: [string, string][] = [
  ["/cars/hyundai-staria-2025-11-s-staria-2025-11-s-2025", "/cars/hyundai-staria-11s-staria-11s-2025"],
  ["/cars/lamborghini-hurricane-evo-spyder-lamborghini-hurricane-evo-spyder-2024", "/cars/lamborghini-huracan-evo-spyder-evo-spyder-2022"],
  ["/cars/lamborghini-urus-2025-urus-2025-2025", "/cars/lamborghini-urus-urus-2024"],
  ["/cars/hyundai-kona-2023-kona-2023-2023", "/cars/hyundai-kona-kona-2023"],
  ["/cars/range-rover-sport-2020", "/brands/range-rover"],
  ["/cars/mercedes-benz-maybach-s650-2020-benz-maybach-s650-2020-2020", "/brands/mercedes"],
  ["/cars/range-rover-sport-sport-2022-2022", "/brands/range-rover"],
  ["/cars/mercedes-benz-s500-2024-s500-2024-2024", "/brands/mercedes"],
  ["/services", "/car-with-driver"],
  ["/bmw-m4-competition-2024", "/brands/bmw"],
  ["/contact-us", "/company/contact"],
  ["/cars/audi-r8-v10-performance-2023", "/cars/audi-r8-v10-performance-2024"],
  ["/our-cars", "/cars"],
  ["/cars/mercedes-benz-maybach-v300-2023-maybach-v300-2023-2023", "/brands/mercedes"],
  ["/cars/bentley-continental-gtc-speed-v12-2024-2024", "/cars/bentley-continental-gtc-speed-v12-continental-gtc-speed-v12-2024"],
  // Pages that moved in the 2026 rebuild
  ["/categories/car-with-driver", "/car-with-driver"],
  ["/about", "/company/about"],
  ["/about-us", "/company/about"],
  ["/contact", "/company/contact"],
  ["/privacy-policy", "/legal/privacy-policy"],
  ["/terms-conditions", "/legal/terms-conditions"],
  ["/terms-of-use", "/legal/terms-of-use"],
];

// -------------------------------------------------------------- reviews

const REVIEWS = [
  {
    authorName: "Nikko Jake Angelo Jarlan",
    reviewDate: "2025-12-13",
    title: "Luxus Car Rental is always my on the go rental company.",
    body: "It is fast, reliable, friendly staff and easy to deal with. Specially Gulzar who look after my entire experience from handing over to returning back. Thank you and will always come back!",
    authorAvatar: "https://lh3.googleusercontent.com/a/ACg8ocIEqt0ZACqJ_NsG6RDOd2RATZxHYYgRNZOhbvY5oy3i5LM4BQ=w96-h96-p-rp-mo-br100",
    sourceUrl: "https://maps.app.goo.gl/ZYxddcKqM1WFhrST9",
  },
  {
    authorName: "Vijayabaskar Vijayan",
    reviewDate: "2025-12-10",
    title: "A wonderful experience",
    body: "From Luxus, we got Staria 11 seater for 9 days and had a wonderful experience. Simple procedure for vehicle receiving and handed over, salik payment and any fine payment. Got it in clean and good condition. Recommend for my friends and families.",
    authorAvatar: "https://lh3.googleusercontent.com/a-/ALV-UjUvWUZgA0PVwSGvNIaf3TSgoknEkPg-Shpw1sCygNOdjiPWfjiD=w96-h96-p-rp-mo-br100",
    sourceUrl: "https://maps.app.goo.gl/2kig5t8mrGUi3xuH8",
  },
  {
    authorName: "Elena-Andreea Buga",
    reviewDate: "2025-12-08",
    title: "Highly recommended",
    body: "We had an amazing experience with Luxus Car Rental. Gulzar was extremely polite, punctual, and professional from start to finish. He personally picked us up from the airport and made sure everything went smoothly with the car — a beautiful green Mustang, perfectly clean and in excellent condition. The whole rental process was seamless, and his communication was clear and helpful at every step. Highly recommended for anyone looking for a premium and reliable car rental service in Dubai!",
    authorAvatar: "https://lh3.googleusercontent.com/a/ACg8ocKLCzFj_EE0vvn9m6vyAi17PU3F_LeI-wOSoN5jNUTe8XFQ6g=w96-h96-p-rp-mo-br100",
    sourceUrl: "https://maps.app.goo.gl/bbYPBjn7YpfdDsn47",
  },
  {
    authorName: "Sufyan Bajaber",
    reviewDate: "2025-12-05",
    title: "Truly one of the best car rental companies",
    body: "I had an amazing experience with Luxus Car Rental, the car Range Rover Sport was in excellent condition. Mr. Gulzar was cooperative, supportive, and made the whole process smooth and enjoyable. Truly one of the best car rental companies. Highly recommended!",
    authorAvatar: "https://lh3.googleusercontent.com/a-/ALV-UjVZ5cHc1zXLCkMZ-cq56pqNbH5bWfujiE_Ds8tIZyphgs0jowuK=w96-h96-p-rp-mo-ba6-br100",
    sourceUrl: "https://maps.app.goo.gl/bbYPBjn7YpfdDsn47",
  },
];

// ------------------------------------------------------------- metadata

const META: Record<string, { en: [string, string]; ar: [string, string] }> = {
  HOME: {
    en: [
      "Luxury Car Rental Dubai | Luxus Car Rental",
      "Rent luxury, sports and family cars in Dubai from Luxus Car Rental. Real photos and prices, daily, weekly and monthly rates, chauffeur option and delivery.",
    ],
    ar: [
      "تأجير سيارات فاخرة في دبي | لوكسس لتأجير السيارات",
      "استأجر السيارات الفاخرة والرياضية والعائلية في دبي من لوكسس. صور وأسعار حقيقية، إيجار يومي وأسبوعي وشهري، مع سائق أو بدونه، والتوصيل إلى موقعك.",
    ],
  },
  CARS: {
    en: [
      "All Rental Cars in Dubai – Prices & Availability",
      "Browse every car we rent in Dubai: supercars, luxury SUVs, sedans and vans. Compare daily, weekly and monthly prices and book on WhatsApp.",
    ],
    ar: [
      "جميع سيارات الإيجار في دبي – الأسعار والتوفر",
      "تصفح جميع السيارات المتاحة للإيجار في دبي: سيارات خارقة وسيارات دفع رباعي فاخرة وسيدان وفانات. قارن الأسعار اليومية والأسبوعية والشهرية واحجز عبر واتساب.",
    ],
  },
  BRANDS: {
    en: [
      "Rent a Car by Brand in Dubai",
      "Rent Lamborghini, Rolls-Royce, Bentley, Mercedes-Benz, Range Rover, Porsche and more in Dubai. Choose a brand to see every available model and price.",
    ],
    ar: [
      "استئجار سيارة حسب العلامة التجارية في دبي",
      "استأجر لامبورغيني ورولز رويس وبنتلي ومرسيدس ورينج روفر وبورشه وغيرها في دبي. اختر العلامة لعرض جميع الموديلات المتاحة وأسعارها.",
    ],
  },
  CATEGORIES: {
    en: [
      "Car Rental by Type – SUVs, Sports Cars, Sedans",
      "Find the right rental car in Dubai by type: luxury SUVs, sports cars, supercars, convertibles, sedans, vans and economy cars.",
    ],
    ar: [
      "تأجير السيارات حسب الفئة – دفع رباعي ورياضية وسيدان",
      "اعثر على سيارة الإيجار المناسبة في دبي حسب الفئة: سيارات دفع رباعي فاخرة، رياضية، خارقة، مكشوفة، سيدان، فانات وسيارات اقتصادية.",
    ],
  },
  RENT_WITH_DRIVER: {
    en: [
      "Car With Driver in Dubai – Chauffeur Service",
      "Hire a luxury car with a professional chauffeur in Dubai for airport transfers, business, weddings and city tours. See cars and prices with driver.",
    ],
    ar: [
      "سيارة مع سائق في دبي – خدمة السائق الخاص",
      "استأجر سيارة فاخرة مع سائق محترف في دبي للتنقل من وإلى المطار والأعمال والمناسبات والجولات. شاهد السيارات والأسعار مع السائق.",
    ],
  },
  BLOGS: {
    en: [
      "Dubai Car Rental Guides & Tips",
      "Guides on renting a car in Dubai: costs, deposits, documents, Salik, driving rules and the best cars for every trip.",
    ],
    ar: [
      "أدلة ونصائح تأجير السيارات في دبي",
      "أدلة حول استئجار سيارة في دبي: التكاليف والتأمين والمستندات وسالك وقواعد القيادة وأفضل السيارات لكل رحلة.",
    ],
  },
  CONTACT: {
    en: [
      "Contact Us – Book a Car in Dubai",
      "Call or WhatsApp Luxus Car Rental to book a car in Dubai. Send the car and dates and we confirm availability and price. Support 24/7.",
    ],
    ar: [
      "اتصل بنا – احجز سيارة في دبي",
      "اتصل أو راسل لوكسس لتأجير السيارات عبر واتساب لحجز سيارة في دبي. أرسل السيارة والتواريخ وسنؤكد التوفر والسعر. دعم على مدار الساعة.",
    ],
  },
};

async function main() {
  let created = 0;

  for (const p of SYSTEM_PAGES) {
    const existing = await prisma.page.findFirst({ where: { OR: [{ systemKey: p.systemKey }, { slug: p.slug }] } });
    if (existing) {
      if (!existing.systemKey) {
        await prisma.page.update({ where: { id: existing.id }, data: { systemKey: p.systemKey } });
      }
      continue;
    }
    await prisma.page.create({
      data: {
        systemKey: p.systemKey,
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        content: p.content,
        isPublished: true,
        seo_title: p.seo_title,
        seo_description: p.seo_description,
        translations: p.translations,
      },
    });
    created++;
  }

  for (const [source, destination] of LEGACY_REDIRECTS) {
    const exists = await prisma.redirect.findUnique({ where: { source } });
    if (exists) continue;
    await prisma.redirect.create({ data: { source, destination, permanent: true, note: "Imported from the previous site" } });
    created++;
  }

  if ((await prisma.testimonial.count()) === 0) {
    for (const [i, r] of REVIEWS.entries()) {
      await prisma.testimonial.create({
        data: { ...r, rating: 5, source: "Google", reviewDate: new Date(r.reviewDate), sortOrder: i },
      });
      created++;
    }
  }

  for (const [page, { en, ar }] of Object.entries(META)) {
    const row = await prisma.metadata.findUnique({ where: { page } });
    if (!row) {
      await prisma.metadata.create({
        data: { page, title: en[0], description: en[1], keywords: "", translations: { ar: { title: ar[0], description: ar[1] } } },
      });
      created++;
    } else {
      const t = (row.translations as Record<string, any>) || {};
      if (!t.ar?.title) {
        await prisma.metadata.update({
          where: { id: row.id },
          data: { translations: { ...t, ar: { title: ar[0], description: ar[1] } } },
        });
        created++;
      }
    }
  }

  console.log(`CMS seed finished: ${created} records created or completed.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
