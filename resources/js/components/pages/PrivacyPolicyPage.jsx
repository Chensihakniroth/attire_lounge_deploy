import React from 'react';
import PolicyLayout, { PolicySection, PolicyList, PolicyItem, PolicyContact, PolicyLinks } from '../layouts/PolicyLayout';

const SECTIONS = [
    { id: 'what-we-collect', title: 'What we collect' },
    { id: 'how-we-use-it', title: 'How we use it' },
    { id: 'disclosure', title: 'Who else sees it' },
    { id: 'security', title: 'How we keep it safe' },
    { id: 'consent', title: 'Your consent' },
    { id: 'changes', title: 'Changes to this page' },
];

const PrivacyPolicyPage = () => (
    <PolicyLayout
        title="Privacy Policy"
        intro="Your privacy matters. This page sets out what we collect when you use this site, why we collect it, and how it is kept."
        lastUpdated="19 January 2026"
        sections={SECTIONS}
        description="How Attire Lounge collects, uses and protects the information you give us."
    >
        <PolicySection id="what-we-collect" title="What we collect">
            <p>We may collect personal information when you:</p>
            <PolicyList>
                <PolicyItem>Browse our website and collections.</PolicyItem>
                <PolicyItem>Subscribe to our newsletter (phone number).</PolicyItem>
                <PolicyItem>Book an appointment, request a gift set, or make a purchase.</PolicyItem>
                <PolicyItem>Contact us with an enquiry.</PolicyItem>
            </PolicyList>
        </PolicySection>

        <PolicySection id="how-we-use-it" title="How we use it">
            <p>Your information is used to run the shop and to answer you, including:</p>
            <PolicyList>
                <PolicyItem>Sending our newsletter and seasonal notes, by Telegram or email.</PolicyItem>
                <PolicyItem>Improving the website and the way the shop works.</PolicyItem>
                <PolicyItem>Responding to enquiries, and calling you back about a fitting or an order.</PolicyItem>
            </PolicyList>
        </PolicySection>

        <PolicySection id="disclosure" title="Who else sees it">
            <p>
                We do not sell, trade, or otherwise transfer your personally identifiable information to outside
                parties. That excludes trusted third parties who help us run the shop, and only where they agree to
                keep it confidential.
            </p>
        </PolicySection>

        <PolicySection id="security" title="How we keep it safe">
            <p>
                We use administrative, technical, and physical measures to protect your data. No method is entirely
                impenetrable, but we take every reasonable step to keep your information from being misused.
            </p>
        </PolicySection>

        <PolicySection id="consent" title="Your consent">
            <p>By using this site and subscribing, you consent to this policy.</p>
        </PolicySection>

        <PolicySection id="changes" title="Changes to this page">
            <p>Any change to this policy is posted here, and the date at the top of the page changes with it.</p>
        </PolicySection>

        <PolicyContact>
            <p>Questions about this policy, or about the information we hold on you, are answered at the shop.</p>
            <PolicyLinks />
        </PolicyContact>
    </PolicyLayout>
);

export default PrivacyPolicyPage;
