import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/LegalPage";

const DPO_EMAIL = "dpo@akube9ja.com";

const SECTIONS: LegalSection[] = [
  {
    title: "Information we collect",
    points: [
      { label: "Account", text: "your name, email address, phone number, password and profile photo." },
      { label: "Identity", text: "your NIN and, before withdrawals, your BVN. We also receive your legal name and date of birth from the verification record. We store a coded fingerprint (a keyed hash) of your NIN and BVN, not the numbers themselves." },
      { label: "Address", text: "your house number, landmark, area, city and state." },
      { label: "Marketplace activity", text: "your listings, photos, offers, messages, saved items, reviews, disputes, cancellations and strikes." },
      { label: "Wallet and orders", text: "your wallet balance, wallet PIN and transaction records." },
      { label: "Notifications", text: "your alert preferences, and a device address if you turn on push notifications." },
      { label: "Technical data", text: "our hosting providers process your IP address, browser type and request times to deliver and protect the service. We may also record basic activity, such as listing views." },
    ],
    outro: "You give us most of this yourself. Identity details also come from our verification provider, and messages, offers and reviews may come from other users.",
  },
  {
    title: "Who can see your address",
    highlight: true,
    points: [
      { label: "Everyone", text: "can see only your area, city and state." },
      { label: "A buyer who has funded an order with you", text: "can also see your house number and landmark, so they can collect the item. They can still see it on that order after it is completed." },
      { label: "Authorised staff", text: "may see it when handling support, disputes or fraud." },
    ],
    outro: "Your house number and landmark are never shown on listings or your public profile.",
  },
  {
    title: "What other users can see",
    intro:
      "Your public profile shows your name, photo, general location, verification badges, rating, number of reviews and completed deals, and when you joined. Your listings and reviews are public too. People you trade with can see your offers and messages on that order. If you make a higher offer on an item, other buyers may see the amount, but not your name.",
    outro: "We do not show your email, phone number, NIN, BVN or date of birth to other users.",
  },
  {
    title: "Why we use your data",
    intro: "The Nigeria Data Protection Act 2023 (NDPA) requires a lawful basis for each use. Ours are:",
    points: [
      { label: "To provide the service (contract)", text: "running your account, listings, offers, orders, wallet, messages and support." },
      { label: "To keep people safe (legitimate interest)", text: "verifying identity, stopping duplicate or fake accounts, checking listings, handling disputes and preventing fraud." },
      { label: "To meet legal duties (legal obligation)", text: "keeping required records and answering lawful requests from authorities." },
      { label: "With your permission (consent)", text: "sending browser push notifications. You can withdraw this at any time." },
      { label: "To improve Akube9ja (legitimate interest)", text: "understanding how the marketplace is used." },
    ],
    outro: "Listing without identity verification is not possible, so we cannot let you buy or sell if you choose not to provide a NIN.",
  },
  {
    title: "Automated checks",
    intro:
      "Software, including AI models, checks listing text for contact details, checks photos for watermarks and helps interpret searches. It can block a listing. A seller's account is also suspended automatically at three strikes. You can ask for a person to review either decision by emailing us.",
    outro: "Please do not put private information in listing text, photos or searches.",
  },
  {
    title: "Who we share data with",
    intro: "We do not sell your personal data. These companies process it for us so that Akube9ja can work:",
    points: [
      { label: "Supabase", text: "database and login." },
      { label: "Vercel", text: "website hosting." },
      { label: "Cloudinary", text: "storage of listing and profile photos." },
      { label: "Zeeh Africa", text: "NIN and BVN verification. It receives the number you enter and, for BVN checks, your date of birth." },
      { label: "Numa and WhatsApp", text: "delivery of codes and alerts to your phone number." },
      { label: "Delivrie", text: "delivery of emails, when email is switched on." },
      { label: "OpenRouter and the AI model providers it uses", text: "listing text, listing photos and search phrases, for the checks described above. Their own terms may allow them to keep this content." },
      { label: "Your browser's push service", text: "delivery of push notifications, if you turn them on." },
    ],
    outro: "We may also share data with authorities, courts or regulators where the law requires it, or with a new owner if the business is sold, under the same protections.",
  },
  {
    title: "Data outside Nigeria",
    intro:
      "Some of these companies store or process data outside Nigeria. Where that happens, we rely on the transfer conditions allowed by the NDPA. Contact us if you would like to know more.",
  },
  {
    title: "Cookies and storage on your device",
    points: [
      { label: "Login cookies", text: "keep you signed in. Akube9ja cannot work properly without them." },
      { label: "Local storage", text: "keeps a copy of your basic profile, your bag, your display choices and your cookie choice on your device." },
    ],
    outro: "We do not use advertising cookies. You can clear cookies and storage in your browser, which will sign you out.",
  },
  {
    title: "How we protect your data",
    points: [
      { text: "Data travels between your device and our servers over encrypted connections (HTTPS)." },
      { text: "Passwords are stored only in hashed form." },
      { text: "NIN and BVN numbers are not stored in readable form." },
      { text: "Database rules stop users from reading each other's private details, and admin tools are limited to authorised accounts." },
    ],
    outro:
      "No system is completely secure. If a breach is likely to put your rights at high risk, we will tell you, and we will notify the Nigeria Data Protection Commission (NDPC) as the law requires.",
  },
  {
    title: "How long we keep data",
    intro:
      "We keep your data while your account is open. When you delete your account, we remove your login, email, phone number, date of birth, house number, landmark, profile photo link, and NIN and BVN records from your profile, and your name on it is replaced with \"Deleted user\".",
    points: [
      { label: "What stays", text: "order, payment, dispute and review records, and messages you sent, including the name shown on them. The other person may need these, and we may need them for legal, tax or fraud reasons." },
      { label: "Other leftovers", text: "uploaded photos, your general location and activity records may remain. Email us if you want these removed, and we will do so unless we have a lawful reason to keep them." },
    ],
  },
  {
    title: "Your rights",
    intro: "Under the NDPA, you can ask us to:",
    points: [
      { text: "confirm what data we hold about you and give you a copy, including in a portable format;" },
      { text: "correct data that is wrong or incomplete;" },
      { text: "delete your data, or limit how we use it;" },
      { text: "stop using it where we rely on legitimate interest;" },
      { text: "stop using it where we rely on your consent; and" },
      { text: "have a person review an automated decision that significantly affects you." },
    ],
    outro: (
      <>
        You can edit your address and alert choices, or delete your account, in the app. For anything else, email our
        Data Protection Officer at{" "}
        <a href={`mailto:${DPO_EMAIL}`} className="font-medium underline text-brand-700">
          {DPO_EMAIL}
        </a>
        . We may need to confirm your identity first. You can also complain to the NDPC.
      </>
    ),
  },
  {
    title: "Alerts and codes",
    intro:
      "You can turn push, WhatsApp and email alerts on or off in Settings. Verification codes and collection codes are always sent on WhatsApp, because you need them to use your account and complete orders.",
  },
  {
    title: "Children",
    intro:
      "Akube9ja is for people aged 18 and over. We do not knowingly collect data from children. If you think a child has given us data, email us and we will remove it.",
  },
  {
    title: "Changes to this policy",
    intro:
      "We may update this policy and will change the date at the top when we do. We will tell you in the app or by message about important changes before they apply.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      effectiveDate="26 December 2026"
      intro={
        <>
          This policy explains what personal data Akube9ja Marketplace Limited (&quot;Akube9ja&quot;, &quot;we&quot;,
          &quot;us&quot;) collects, why we use it, who receives it and the choices you have. We are the data controller
          under the Nigeria Data Protection Act 2023. Please read it together with our{" "}
          <Link href="/terms" className="font-medium underline text-brand-700">
            Terms of Service
          </Link>
          .
        </>
      }
      sections={SECTIONS}
      contact={{ text: "Questions about your data? Email", email: DPO_EMAIL }}
      related={{ href: "/terms", label: "Read Terms of Service" }}
    />
  );
}
