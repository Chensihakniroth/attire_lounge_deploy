import React from 'react';
import { Link } from 'react-router-dom';
import PolicyLayout, { PolicySection, PolicyList, PolicyItem, PolicyNote } from '../layouts/PolicyLayout';

const SECTIONS = [
    { id: 'conditions', title: 'Conditions of use' },
    { id: 'privacy', title: 'Privacy' },
    { id: 'copyright', title: 'Copyright' },
    { id: 'communications', title: 'Communications' },
    { id: 'law', title: 'Applicable law' },
    { id: 'comments', title: 'Comments and reviews' },
    { id: 'licence', title: 'Licence and site access' },
];

const TermsOfServicePage = () => (
    <PolicyLayout
        title="Terms of Service"
        intro="These are the terms you accept by using this site. They are short, and they are meant to be read."
        lastUpdated="19 January 2026"
        sections={SECTIONS}
        description="The terms that apply when you use the Attire Lounge website."
    >
        <PolicySection id="conditions" title="Conditions of use">
            <p>
                Your use of our services is subject to the conditions stated here. Every time you visit, use our
                services, or make a purchase, you accept these conditions.
            </p>
        </PolicySection>

        <PolicySection id="privacy" title="Privacy">
            <p>
                Before using this site, read our{' '}
                <Link to="/privacy" className="text-[#0d3542] underline decoration-[#0d3542]/30 underline-offset-4 transition-colors hover:decoration-[#0d3542]">
                    Privacy Policy
                </Link>{' '}
                to understand how we handle your data.
            </p>
        </PolicySection>

        <PolicySection id="copyright" title="Copyright">
            <p>
                All content published on this website (photographs, text, graphics, logos) belongs to Attire Lounge
                and/or its content creators, and is protected by international copyright law.
            </p>
        </PolicySection>

        <PolicySection id="communications" title="Communications">
            <p>
                Communication with us is electronic. By sending an email or using this site, you consent to receive
                electronic communication from us, including newsletter notes and site notices.
            </p>
        </PolicySection>

        <PolicySection id="law" title="Applicable law">
            <PolicyNote>
                By visiting this website you agree that the laws of the Kingdom of Cambodia, without regard to
                conflict of law principles, govern these terms and any dispute that may arise.
            </PolicyNote>
        </PolicySection>

        <PolicySection id="comments" title="Comments and reviews">
            <p>
                Visitors may post content as long as it is not obscene, illegal, defamatory, or an infringement of
                intellectual property. We reserve the right to remove or edit such content.
            </p>
        </PolicySection>

        <PolicySection id="licence" title="Licence and site access">
            <p>
                We grant you a limited licence to access and make personal use of this website. It may not be
                downloaded or modified without our written consent.
            </p>
            <PolicyList>
                <PolicyItem>No part of the site may be resold or reproduced commercially.</PolicyItem>
                <PolicyItem>Photographs of our pieces remain ours, wherever they are shown.</PolicyItem>
            </PolicyList>
        </PolicySection>
    </PolicyLayout>
);

export default TermsOfServicePage;
