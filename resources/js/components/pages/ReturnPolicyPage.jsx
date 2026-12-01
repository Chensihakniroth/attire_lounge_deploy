import React from 'react';
import { Link } from 'react-router-dom';
import PolicyLayout, { PolicySection, PolicyList, PolicyItem, PolicyNote, PolicyContact, PolicyLinks } from '../layouts/PolicyLayout';

const SECTIONS = [
    { id: 'local', title: 'In store and local' },
    { id: 'provincial', title: 'Provincial orders' },
    { id: 'conditions', title: 'Conditions for all returns' },
    { id: 'start', title: 'Starting a return' },
];

const ReturnPolicyPage = () => (
    <PolicyLayout
        title="Return Policy"
        intro="A piece should be right when it leaves the shop. What we can and cannot take back depends on how it was bought and where it went."
        lastUpdated="19 January 2026"
        sections={SECTIONS}
        description="Returns and exchanges at Attire Lounge: local purchases, provincial orders, and the conditions that apply."
    >
        <PolicySection id="local" title="In store and local">
            <p>Bought at the shop or delivered inside Phnom Penh:</p>
            <PolicyList>
                <PolicyItem>
                    Return or exchange within <strong className="font-normal text-[#0d3542]">one to two days</strong> of
                    purchase.
                </PolicyItem>
                <PolicyItem>
                    The piece must be unworn, unwashed, and unaltered, with its original tags still on it.
                </PolicyItem>
                <PolicyItem>Bring the receipt, or the phone number the purchase was made under.</PolicyItem>
            </PolicyList>
        </PolicySection>

        <PolicySection id="provincial" title="Provincial orders">
            <PolicyNote>
                Orders sent outside Phnom Penh cannot be returned or refunded. No alterations are offered on those
                orders, so please check the sizing guide before buying.
            </PolicyNote>
            <p>
                If a piece arrives damaged or is not what you ordered, call the shop within 48 hours of receiving it
                and we will put it right.
            </p>
        </PolicySection>

        <PolicySection id="conditions" title="Conditions for all returns">
            <PolicyList>
                <PolicyItem>
                    Anything worn, used, or altered is <strong className="font-normal text-[#0d3542]">not</strong>{' '}
                    eligible for a refund or exchange.
                </PolicyItem>
                <PolicyItem>
                    Sale pieces, custom and made-to-measure work, and accessories (ties, pocket squares, cufflinks)
                    are final sale.
                </PolicyItem>
                <PolicyItem>Return shipping, where it applies, is paid by the customer.</PolicyItem>
                <PolicyItem>Refunds go back the way they were paid, at the shop.</PolicyItem>
            </PolicyList>
        </PolicySection>

        <PolicySection id="start" title="Starting a return">
            <p>
                To start a return on an eligible order, visit the shop in Phnom Penh, or write to us and tell us the
                piece and the date it was bought. We answer within one working day.
            </p>
            <p>
                Not sure whether a piece is covered?{' '}
                <Link to="/contact" className="text-[#0d3542] underline decoration-[#0d3542]/30 underline-offset-4 transition-colors hover:decoration-[#0d3542]">
                    Book an appointment
                </Link>{' '}
                and we will look at it with you.
            </p>
        </PolicySection>

        <PolicyContact>
            <p>Write, call, or come in. Either is enough.</p>
            <PolicyLinks />
        </PolicyContact>
    </PolicyLayout>
);

export default ReturnPolicyPage;
