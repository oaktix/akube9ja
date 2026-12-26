import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/LegalPage";

const SECTIONS: LegalSection[] = [
  {
    title: "Payments are in test mode",
    highlight: true,
    intro:
      "Wallet deposits, balances, escrow holds, refunds and withdrawals on Akube9ja are currently simulated. Balances shown in the app are test balances. They are not real money and cannot be paid out.",
    outro:
      "Do not send real money to any account number shown in the app, and do not hand over an item in exchange for a test balance. We will update these Terms before real payments begin. The payment rules below describe how orders work in the app and will apply to real payments from that date.",
  },
  {
    title: "Who can use Akube9ja",
    intro: "By creating an account or using Akube9ja, you agree to these Terms and our Privacy Policy. To buy or sell, you must:",
    points: [
      { text: "be at least 18 years old;" },
      { text: "have a Nigerian mobile number that can receive WhatsApp messages;" },
      { text: "have your own valid National Identification Number (NIN); and" },
      { text: "give accurate information and keep your login details, wallet PIN and codes private." },
    ],
  },
  {
    title: "Identity verification",
    points: [
      { label: "NIN and phone", text: "You must verify both before you can list an item or make an offer." },
      { label: "BVN", text: "You must verify your Bank Verification Number before you can withdraw. The name on it must match your verified name." },
      { label: "One account each", text: "A NIN or BVN can be linked to only one account." },
      { label: "Your name", text: "Your profile name is set from your NIN record and locked after verification. Contact us if your legal name changes." },
      { label: "Misuse", text: "Using someone else's identity, or a false one, will lead to suspension. We may report it to the authorities." },
    ],
    outro: "Verification confirms that identity details match a record. It is not a guarantee of anyone's honesty or of an item's quality.",
  },
  {
    title: "Our role",
    intro:
      "Akube9ja is a marketplace. Items are sold by our users, not by us. We do not own, inspect, store or deliver them, and the sale contract is between the buyer and the seller.",
  },
  {
    title: "Listing items",
    intro: "If you sell on Akube9ja, you must own the item or have the right to sell it. Your listing must use accurate photos and disclose known faults. You may not:",
    points: [
      { text: "list stolen, counterfeit, recalled or illegal items, weapons, drugs, prescription medicine, or anything Nigerian law does not allow you to sell;" },
      { text: "list devices that are blacklisted or locked to an account you cannot remove; or" },
      { text: "put phone numbers, social media handles or other contact details in a listing." },
    ],
    outro:
      "Automated tools check listing text and photos and may block a listing. They can make mistakes, so contact us if you think yours was blocked in error. We may remove any listing that breaks these Terms.",
  },
  {
    title: "Offers",
    points: [
      { text: "You can have one active offer on an item at a time, and you cannot make an offer on your own listing." },
      { text: "Buyers and sellers can accept, counter, decline or cancel while an offer is being negotiated." },
      { text: "If someone makes a higher offer, we may show the amount to other buyers of that item. We do not show who made it." },
      { text: "When an offer is accepted, the item is reserved and other open offers on it are closed." },
    ],
  },
  {
    title: "Payment, inspection and collection code",
    points: [
      { label: "Escrow", text: "The buyer's payment is held on the order and is not released to the seller until collection is confirmed. Do not pay or accept payment outside Akube9ja. We cannot protect those deals." },
      { label: "Address", text: "Once the order is funded, the buyer can see the seller's full handover address." },
      { label: "Meeting", text: "Meet in a safe public place where possible. You are responsible for your own safety when meeting." },
      { label: "Inspection", text: "The buyer should inspect and test the item fully before confirming." },
      { label: "Collection code", text: "After the buyer confirms they are satisfied, we send them a 6-digit code on WhatsApp. Giving that code to the seller means the buyer accepts the item and agrees to release the payment." },
    ],
    outro: "Never share your collection code before you have inspected the item. Akube9ja staff will never ask for it.",
  },
  {
    title: "Fees",
    intro:
      "Buyers pay no platform fee. Sellers pay a 10% commission on each completed sale, which is deducted from the payout. Listing is free, and there is no commission if the item does not sell.",
  },
  {
    title: "Cancellations and seller strikes",
    points: [
      { label: "Before payment", text: "Either side can end a negotiation. Once an offer has been accepted, only the buyer can cancel it, and must give a reason." },
      { label: "After payment", text: "The buyer can cancel before sharing the collection code, and must give a reason. The held amount is returned to the buyer's Akube9ja wallet." },
      { label: "Strikes", text: "Each time a buyer cancels a funded order, the seller receives a strike. At three strikes, the seller's account is suspended automatically." },
      { label: "Reviews of strikes", text: "If you think a strike or suspension is unfair, email us with the order details and a person will review it." },
    ],
  },
  {
    title: "Disputes",
    intro:
      "Either side can open a dispute on a funded or completed order from the collection page. Do not share the collection code if there is a problem with the item. We may review the order history, chat messages and anything either side sends us, then decide in favour of the buyer or the seller. Both sides will be told the outcome.",
    outro: "Our decision does not remove any right you have under the law or to go to court.",
  },
  {
    title: "Reviews and messages",
    intro:
      "You can review the other person once an order is completed or cancelled. Reviews must be honest and based on that order. They are public and cannot be edited after you submit them. Do not use reviews or messages to harass, threaten, defraud or share someone's private information.",
  },
  {
    title: "Your content",
    intro:
      "You keep ownership of the photos and text you upload. You allow us to store, resize, display and share them as needed to run and promote the marketplace. Only upload content you have the right to use.",
  },
  {
    title: "Suspending or closing accounts",
    points: [
      { text: "We may restrict or suspend an account that breaks these Terms, creates a risk to others, or must be restricted by law." },
      { text: "You can delete your account at any time, unless you have an active order. Finish or cancel it first." },
      { text: "Some records are kept after deletion, as explained in our Privacy Policy." },
    ],
  },
  {
    title: "Our responsibility to you",
    intro:
      "We work to keep Akube9ja available and secure, but we cannot promise that it will never be interrupted or free of errors. As far as the law allows, we are not responsible for the condition of items, for what users do, or for deals made outside Akube9ja.",
    outro:
      "Nothing in these Terms removes rights you have under the Federal Competition and Consumer Protection Act 2018, or limits responsibility that cannot be limited by law.",
  },
  {
    title: "Law and changes to these Terms",
    points: [
      { label: "Law", text: "These Terms are governed by the laws of the Federal Republic of Nigeria." },
      { label: "Resolving problems", text: "Please contact us first. A dispute with us that we cannot settle together may go to mediation or arbitration in Lagos State under the Arbitration and Mediation Act 2023." },
      { label: "Changes", text: "We may update these Terms and will change the date at the top when we do. We will tell you in the app or by message about important changes before they apply." },
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      effectiveDate="26 December 2026"
      intro={
        <>
          These Terms are an agreement between you and Akube9ja Marketplace Limited (&quot;Akube9ja&quot;,
          &quot;we&quot;, &quot;us&quot;). They cover your use of our website, app and services in Nigeria. Our{" "}
          <Link href="/privacy" className="font-medium underline text-brand-700">
            Privacy Policy
          </Link>{" "}
          explains how we handle your personal data.
        </>
      }
      sections={SECTIONS}
      contact={{ text: "Questions about these Terms? Email", email: "legal@akube9ja.com" }}
      related={{ href: "/privacy", label: "Read Privacy Policy" }}
    />
  );
}
