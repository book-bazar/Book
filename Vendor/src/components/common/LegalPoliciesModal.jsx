import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export const LEGAL_POLICIES = [
  {
    id: 'terms',
    label: 'Terms & Conditions',
    title: 'Terms and Conditions',
    subtitle: 'The rules that apply when you use Book Bazar to buy, read and share eBooks.',
    meta: {
      effectiveDate: '15 December 2026',
      version: '1.0',
      appliesTo: 'www.bookbazar.in and the Book Bazar mobile application',
      operator: 'VGM SOFT TECH, Coimbatore, Tamil Nadu, India',
    },
    sections: [
      {
        heading: '1. Introduction and acceptance',
        paragraphs: [
          'Welcome to Book Bazar, an online multilingual eBook platform operated by VGM SOFT TECH ("Book Bazar", "we", "us", "our"). Book Bazar offers an eBook marketplace and a reader community, including personalised recommendations, book clubs, chat rooms and live podcasts, through www.bookbazar.in and the Book Bazar mobile application (together, the "Platform").',
          'These Terms and Conditions ("Terms") form a legally binding agreement between you and Book Bazar. By creating an account, accessing or using the Platform, or purchasing any content, you confirm that you have read, understood and agreed to these Terms, our Privacy Policy, Payment Terms and Data Security Policy. If you do not agree, please do not use the Platform.',
        ],
      },
      {
        heading: '2. Eligibility and accounts',
        bullets: [
          'You must be at least 18 years old, or use the Platform under the supervision and consent of a parent or legal guardian if you are a minor.',
          'You must provide accurate, current and complete information when registering and keep it updated.',
          'You are responsible for keeping your login credentials confidential and for all activity under your account. Notify us immediately of any unauthorised use.',
          'One person may hold one account. Accounts may not be sold, transferred or shared.',
        ],
      },
      {
        heading: '3. Services we provide',
        bullets: [
          'eBook marketplace: purchase, rent or access eBooks in multiple languages, including free and paid titles.',
          'Reader community: book clubs, chat rooms, reviews, ratings and live podcasts.',
          'Personalised recommendations based on your reading activity and preferences.',
          'Publisher and author tools, where made available, to list and sell content on the Platform.',
        ],
        paragraphs: ['We may add, change, suspend or discontinue any feature at any time, with reasonable notice where practicable.'],
      },
      {
        heading: '4. Licence to use purchased content',
        paragraphs: [
          'When you purchase or access an eBook, you receive a limited, personal, non-exclusive, non-transferable, revocable licence to read it through the Platform for your own non-commercial use. You do not acquire ownership of the content. Unless the listing says otherwise, you may not:',
        ],
        bullets: [
          "copy, download outside the Platform's permitted features, reproduce, distribute, resell, lend, rent, publicly display or share any eBook or part of it;",
          'remove, bypass or tamper with any digital rights management, watermark, encryption or access control;',
          'use content to train, fine-tune or feed any artificial intelligence or machine learning system, or to scrape or mine data from the Platform.',
        ],
      },
      {
        heading: '5. Intellectual property',
        paragraphs: [
          'The Platform, including its software, design, logos, trademarks, text and graphics, is owned by or licensed to VGM SOFT TECH and protected by the Copyright Act, 1957, the Trade Marks Act, 1999 and other applicable laws. eBooks and other content remain the property of their respective authors, publishers and rights holders. No right is granted to you except as expressly stated in these Terms.',
        ],
      },
      {
        heading: '6. User content and community conduct',
        paragraphs: [
          'You are solely responsible for reviews, comments, messages, club posts, chat-room messages, podcast contributions and any other content you submit ("User Content"). You grant Book Bazar a non-exclusive, worldwide, royalty-free licence to host, display, reproduce and distribute your User Content on the Platform for the purpose of operating and promoting the service. You confirm that you have the right to post it.',
          'You agree not to post or do anything that:',
        ],
        bullets: [
          'is unlawful, defamatory, obscene, hateful, harassing, threatening, or promotes violence or discrimination;',
          'infringes copyright, trademark, privacy or other rights of any person, including uploading pirated books;',
          'contains spam, malware, phishing links, or unauthorised advertising;',
          'impersonates another person or misrepresents your affiliation;',
          "attempts to disrupt, probe, reverse engineer or gain unauthorised access to the Platform or other users' accounts;",
          'violates the Information Technology Act, 2000, the IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, or any other applicable Indian law.',
        ],
        afterParagraphs: [
          'Live chat rooms and podcasts may be moderated. We may remove content and suspend or terminate accounts that breach these Terms, without prior notice where necessary to protect the Platform or its users.',
        ],
      },
      {
        heading: '7. Pricing, orders and payment',
        paragraphs: [
          'Prices are shown in Indian Rupees (INR) and include applicable taxes unless stated otherwise. Orders are confirmed only after successful payment. Payments are processed through third-party payment gateways. Full details on payment methods, failed transactions, refunds and cancellations are set out in our Payment Terms, which form part of these Terms.',
        ],
      },
      {
        heading: '8. Delivery of digital content',
        paragraphs: [
          'eBooks are delivered digitally and are available in your Book Bazar library after successful payment. We do not ship physical goods. Access depends on your internet connection, device compatibility and continued use of a valid account.',
        ],
      },
      {
        heading: '9. Authors, publishers and sellers',
        paragraphs: [
          'If you list content on the Platform, you confirm that you own or are authorised to distribute it, that it does not infringe any third-party rights, and that it complies with applicable law. You agree to indemnify Book Bazar against claims arising from your content. Revenue share, payout schedules and related commercial terms will be set out in a separate publisher agreement or listing terms. Book Bazar may remove any listing that is the subject of a credible rights complaint.',
        ],
      },
      {
        heading: '10. Copyright complaints and takedown',
        paragraphs: [
          'If you believe content on the Platform infringes your rights, write to us at mathiraagul.ravichandran@vgmsofttech.com with: your contact details; a description of the work; the location (URL) of the allegedly infringing content; proof of ownership or authority; and a statement made in good faith that the use is unauthorised. We will review and, where appropriate, remove or disable access to the content and may notify the uploader.',
        ],
      },
      {
        heading: '11. Third-party services and links',
        paragraphs: [
          'The Platform may contain links to, or integrate with, third-party services such as payment gateways, analytics and cloud providers. We are not responsible for their content, availability or practices. Your use of them is subject to their own terms.',
        ],
      },
      {
        heading: '12. Suspension and termination',
        paragraphs: [
          'You may stop using the Platform and request deletion of your account at any time. We may suspend or terminate your access if you breach these Terms, misuse the Platform, engage in fraud or chargeback abuse, or if required by law. On termination, your licence to access purchased content ends, subject to any refund obligations under the Payment Terms or applicable law.',
        ],
      },
      {
        heading: '13. Disclaimers',
        paragraphs: [
          'The Platform and all content are provided on an "as is" and "as available" basis. To the fullest extent permitted by law, we make no warranty that the Platform will be uninterrupted, error-free or free of harmful components, or that content will meet your expectations. Views expressed in books, reviews, chats and podcasts are those of their authors and speakers, not of Book Bazar.',
        ],
      },
      {
        heading: '14. Limitation of liability',
        paragraphs: [
          'To the extent permitted by law, Book Bazar and its directors, employees and partners will not be liable for any indirect, incidental, special or consequential loss, or loss of data, profit or goodwill, arising out of your use of the Platform. Our total aggregate liability for any claim relating to the Platform will not exceed the amount you paid to Book Bazar in the three (3) months preceding the event giving rise to the claim. Nothing in these Terms excludes liability that cannot be excluded under applicable law, including your rights as a consumer.',
        ],
      },
      {
        heading: '15. Indemnity',
        paragraphs: [
          'You agree to indemnify and hold harmless Book Bazar from any claim, loss or expense (including reasonable legal fees) arising from your breach of these Terms, your User Content, or your violation of any law or third-party right.',
        ],
      },
      {
        heading: '16. Changes to these Terms',
        paragraphs: [
          'We may update these Terms from time to time. The updated version will be posted on the Platform with a revised effective date, and for material changes we will notify you through the website, app or email. Continued use after the effective date means you accept the changes.',
        ],
      },
      {
        heading: '17. Governing law and dispute resolution',
        paragraphs: [
          'These Terms are governed by the laws of India. We encourage you to first contact us to resolve any dispute informally. If it is not resolved within 30 days, the courts at Coimbatore, Tamil Nadu shall have exclusive jurisdiction, without prejudice to any rights you have as a consumer under the Consumer Protection Act, 2019 to approach the appropriate consumer forum.',
        ],
      },
      {
        heading: '18. General',
        bullets: [
          'Entire agreement: these Terms, with the Privacy Policy, Payment Terms and Data Security Policy, are the complete agreement between you and Book Bazar.',
          'Severability: if any provision is held invalid, the rest remains in effect.',
          'No waiver: failure to enforce a provision is not a waiver of it.',
          'Assignment: we may assign these Terms in connection with a merger, restructuring or sale of the business; you may not assign yours without our consent.',
          'Electronic record: these Terms are an electronic record under the Information Technology Act, 2000 and do not require physical signatures.',
        ],
      },
    ],
    contactRole: 'Grievance Officer / Support',
  },
  {
    id: 'privacy',
    label: 'Privacy Policy',
    title: 'Privacy Policy',
    subtitle: 'How Book Bazar collects, uses, shares and protects your personal data.',
    meta: {
      effectiveDate: '15 December 2026',
      version: '1.0',
      appliesTo: 'www.bookbazar.in and the Book Bazar mobile application',
      operator: 'VGM SOFT TECH, Coimbatore, Tamil Nadu, India',
    },
    sections: [
      {
        heading: '1. About this policy',
        paragraphs: [
          'VGM SOFT TECH ("Book Bazar", "we", "us") respects your privacy. This Privacy Policy explains what personal data we collect when you use www.bookbazar.in and the Book Bazar mobile application, how we use and protect it, who we share it with, and the choices and rights you have. It is prepared in line with the Information Technology Act, 2000, the IT (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011, and the Digital Personal Data Protection Act, 2023, as applicable to us.',
        ],
      },
      {
        heading: '2. Information we collect',
        table: {
          headers: ['Category', 'Examples', 'When collected'],
          rows: [
            ['Account details', 'Name, email address, mobile number, password (stored in hashed form), preferred language, profile photo', 'Registration and profile updates'],
            ['Purchase and payment data', 'Order history, amount, transaction ID, payment status, billing details. Card, UPI or net-banking details are handled by our payment gateway; we do not store full card numbers, CVV or UPI PIN.', 'When you buy content'],
            ['Reading and activity data', 'Library, reading progress, bookmarks, ratings, reviews, searches, genre and language preferences', 'While using the Platform'],
            ['Community content', 'Posts, messages in book clubs and chat rooms, podcast participation', 'When you interact socially'],
            ['Device and technical data', 'IP address, device type, operating system, app version, browser, crash logs, cookies and similar identifiers', 'Automatically on use'],
            ['Support communications', 'Emails, messages and feedback you send us', 'When you contact us'],
            ['Author / publisher data', 'Business name, bank or payout details, tax details (such as PAN or GSTIN where applicable), content you upload', 'When you list content'],
          ],
        },
        afterParagraphs: [
          'We do not knowingly collect sensitive categories of data such as health, religion or biometric information, and ask you not to share them in public community spaces.',
        ],
      },
      {
        heading: '3. How we use your information',
        bullets: [
          'to create and manage your account and provide the services you request;',
          'to process payments, deliver purchased eBooks, issue invoices and handle refunds;',
          'to personalise recommendations, book clubs and content you see;',
          'to operate community features, moderate content and enforce our Terms;',
          'to send service messages such as order confirmations, security alerts and policy updates;',
          'to send offers or newsletters, only where you have agreed, and you may opt out at any time;',
          'to analyse usage, fix bugs and improve performance and features;',
          'to detect, prevent and investigate fraud, abuse and security incidents;',
          'to comply with legal obligations, such as tax and accounting requirements, and lawful requests from authorities.',
        ],
      },
      {
        heading: '4. Legal basis and consent',
        paragraphs: [
          'We process your personal data with your consent, which you give when you register or opt in, and where processing is necessary to provide the service you asked for, to meet legal obligations, or for other legitimate uses permitted by law. You may withdraw consent at any time by contacting us or changing settings in the app; withdrawal does not affect processing already done, and may limit some features.',
        ],
      },
      {
        heading: '5. Who we share information with',
        paragraphs: ['We do not sell your personal data. We share it only as needed with:'],
        bullets: [
          'Payment gateway providers (for example, Razorpay) to process transactions securely;',
          'Cloud hosting, storage, analytics, email and SMS service providers that process data on our behalf under confidentiality and security obligations;',
          'Authors and publishers, only in aggregated or non-identifying form (such as sales counts), unless you agree otherwise;',
          'Government or regulatory authorities, courts and law enforcement when required by law or to protect rights, safety and security;',
          'A successor entity in the event of a merger, acquisition or restructuring, subject to this policy continuing to protect your data.',
        ],
        afterParagraphs: ['Content you post publicly (reviews, club posts, chat messages) may be visible to other users.'],
      },
      {
        heading: '6. Cookies and similar technologies',
        paragraphs: [
          'We use cookies and similar technologies to keep you signed in, remember preferences, measure performance and understand how the Platform is used. You can control cookies through your browser settings; disabling essential cookies may affect functionality. In the mobile app, you can manage permissions and advertising identifiers from your device settings.',
        ],
      },
      {
        heading: '7. Data retention',
        table: {
          headers: ['Data', 'Retention'],
          rows: [
            ['Account and profile data', 'Until you delete your account, plus a short period to complete deletion'],
            ['Order and transaction records', 'As required by tax, accounting and other laws (generally up to 8 years)'],
            ['Support communications', 'Up to 2 years after the issue is closed'],
            ['Logs and security records', 'As needed for security and legal compliance, generally up to 1 year'],
          ],
        },
        afterParagraphs: ['When data is no longer required, we delete it or anonymise it.'],
      },
      {
        heading: '8. Data security',
        paragraphs: [
          'We use reasonable technical and organisational safeguards including encryption in transit, access controls and monitoring. More detail is in our Data Security Policy. No method of transmission or storage is completely secure, so we cannot guarantee absolute security, but we will act promptly and notify affected users and authorities where required by law if a breach occurs.',
        ],
      },
      {
        heading: '9. Your rights and choices',
        bullets: [
          'Access a summary of the personal data we hold about you;',
          'Correct or update inaccurate or incomplete data;',
          'Erase your data and close your account, subject to legal retention requirements;',
          'Withdraw consent and opt out of marketing messages through the unsubscribe link or app settings;',
          'Grievance redressal: raise a complaint with our Grievance Officer below and, if unresolved, with the Data Protection Board of India once constituted, or other competent authority;',
          'Nominate another person to exercise your rights in the event of your death or incapacity, as provided under the DPDP Act.',
        ],
        afterParagraphs: ['We will respond to verified requests within a reasonable time, generally within 30 days.'],
      },
      {
        heading: "10. Children's privacy",
        paragraphs: [
          'Book Bazar is intended for users aged 18 and above. Where a person under 18 uses the Platform, it must be with verifiable consent of a parent or legal guardian. We do not knowingly track, profile or target advertising at children. If you believe a child has provided data without consent, contact us and we will delete it.',
        ],
      },
      {
        heading: '11. Storage and transfer of data',
        paragraphs: [
          'Your data is primarily stored on secure servers and may be processed by our service providers. Where data is transferred outside India, we take steps so that it remains protected in line with applicable law.',
        ],
      },
      {
        heading: '12. Third-party links',
        paragraphs: [
          'The Platform may link to external sites or services. We are not responsible for their privacy practices; please review their policies.',
        ],
      },
      {
        heading: '13. Changes to this policy',
        paragraphs: [
          'We may update this Privacy Policy from time to time. The latest version will always be available on the Platform with its effective date. Where changes are significant, we will notify you through the website, app or email.',
        ],
      },
    ],
    contactRole: 'Grievance Officer',
  },
  {
    id: 'security',
    label: 'Data Security Policy',
    title: 'Data Security Policy',
    subtitle: 'The measures Book Bazar uses to keep your data and content secure.',
    meta: {
      effectiveDate: '15 December 2026',
      version: '1.0',
      appliesTo: 'www.bookbazar.in and the Book Bazar mobile application',
      operator: 'VGM SOFT TECH, Coimbatore, Tamil Nadu, India',
    },
    sections: [
      {
        heading: '1. Purpose and scope',
        paragraphs: [
          'This Data Security Policy describes how VGM SOFT TECH protects the personal data and content processed through Book Bazar at www.bookbazar.in and the Book Bazar mobile application. It applies to our team, contractors and service providers who handle Book Bazar data, and supports our Privacy Policy and our obligations under the Information Technology Act, 2000, the SPDI Rules, 2011 and the Digital Personal Data Protection Act, 2023.',
        ],
      },
      {
        heading: '2. Our security principles',
        bullets: [
          'Least privilege: people and systems get only the access they need for their role.',
          'Defence in depth: multiple layers of controls across application, data, network and people.',
          'Privacy by design: we collect only the data we need and protect it throughout its life.',
          'Continuous improvement: we review controls regularly and fix weaknesses promptly.',
        ],
      },
      {
        heading: '3. Data classification',
        table: {
          headers: ['Class', 'Examples', 'Handling'],
          rows: [
            ['Confidential', 'Passwords (hashed), authentication tokens, payout and bank details, security keys', 'Strongest controls; encrypted; very restricted access'],
            ['Personal', 'Name, email, phone, order history, reading activity', 'Encrypted in transit; access-controlled; logged'],
            ['Internal', 'Business and operational information, source code', 'Restricted to authorised team members'],
            ['Public', 'Published book listings, public reviews', 'Integrity protected'],
          ],
        },
      },
      {
        heading: '4. Technical safeguards',
        bullets: [
          'Encryption: All traffic between your device and Book Bazar is encrypted using HTTPS/TLS. Sensitive data at rest, such as databases, backups and file storage, is encrypted where supported by the hosting provider. Passwords are never stored in plain text; they are hashed using strong, salted algorithms.',
          'Authentication and access control: Role-based access control for administrators, staff, authors and users; strong password requirements and secure session handling with token expiry; multi-factor authentication for administrative, cloud and source-code accounts; access revoked promptly when a team member changes role or leaves.',
          'Application security: Secure development practices aligned with the OWASP Top 10, including input validation, output encoding and protection against injection, XSS and CSRF attacks; code review and dependency updates; rate limiting and abuse detection on login, registration and API endpoints; digital rights management and access controls to protect eBook content.',
          'Infrastructure and network: Hosting on reputable cloud providers with firewalls, network segregation and restricted administrative access; separation of development, testing and production environments; regular patching; logging and monitoring of access and unusual activity.',
        ],
      },
      {
        heading: '5. Payment security',
        paragraphs: [
          "All payments are processed by a PCI DSS compliant third-party payment gateway. Card, UPI and net-banking credentials are entered on the gateway's secure page and are not stored on Book Bazar servers. We store only transaction references, status and amount, and we verify payment confirmations from the gateway using secure server-side signature verification before delivering content.",
        ],
      },
      {
        heading: '6. Backups and business continuity',
        bullets: [
          'Regular automated backups of databases and critical files, stored securely and separately from production.',
          'Restoration of backups is tested periodically.',
          'Documented recovery steps to restore services after an outage or incident.',
        ],
      },
      {
        heading: '7. Organisational safeguards',
        bullets: [
          'Team members and contractors sign confidentiality undertakings and receive security and data-protection awareness guidance.',
          'Access to personal data is limited to those who need it to do their work, and is logged.',
          'Service providers are selected with care and are bound by contract to protect data and use it only for our instructions.',
          'Security responsibilities are assigned to a named owner (see Contact section).',
        ],
      },
      {
        heading: '8. Vulnerability management',
        paragraphs: [
          "We monitor for known vulnerabilities and fix them based on severity. If you discover a security issue, please report it responsibly to mathiraagul.ravichandran@vgmsofttech.com with details to reproduce it. Please do not access other users' data, disrupt the service, or disclose the issue publicly before we have had a reasonable chance to fix it. We will acknowledge valid reports and work to resolve them promptly.",
        ],
      },
      {
        heading: '9. Incident response and breach notification',
        table: {
          headers: ['Stage', 'What we do'],
          rows: [
            ['Detect and report', 'Monitor systems; staff must report suspected incidents immediately'],
            ['Contain', 'Isolate affected systems, revoke compromised credentials, stop the spread'],
            ['Assess', 'Determine what data and which users are affected and the cause'],
            ['Notify', 'Report to CERT-In within 6 hours of becoming aware of a reportable cyber incident, as required by law, and to the Data Protection Board and affected users where the DPDP Act requires'],
            ['Recover and learn', 'Restore services, fix root cause and update controls to prevent recurrence'],
          ],
        },
      },
      {
        heading: '10. Data retention and secure deletion',
        paragraphs: [
          'We keep personal data only as long as needed for the purposes in our Privacy Policy or as required by law. When data is no longer needed, or when you validly request deletion, we delete or anonymise it from active systems and, in due course, from backups.',
        ],
      },
      {
        heading: '11. Community and content safety',
        paragraphs: [
          'Book clubs, chat rooms and live podcasts are moderated to reduce abuse. Users can report content and accounts, and we may remove content, restrict features or suspend accounts to protect users and the Platform. Please do not share passwords, OTPs or financial details in chats or public posts.',
        ],
      },
      {
        heading: '12. What you can do to stay safe',
        bullets: [
          'Use a strong, unique password and do not share it or any OTP with anyone, including people claiming to be Book Bazar staff.',
          'Keep your device, operating system and the Book Bazar app up to date.',
          'Download the app only from official stores and use only the official website, www.bookbazar.in.',
          'Log out on shared devices and report suspicious activity or unauthorised purchases immediately.',
        ],
      },
      {
        heading: '13. Compliance and review',
        paragraphs: [
          'We aim to comply with applicable Indian laws and regulations on data protection, cyber security and electronic payments, and follow recognised good practice such as ISO/IEC 27001-aligned controls. This policy is reviewed at least once a year and whenever there are significant changes to our systems or the law. The latest version is always available on the Platform.',
        ],
      },
    ],
    contactRole: 'Security & Data Protection Contact',
  },
  {
    id: 'payment',
    label: 'Payment Terms',
    title: 'Payment Terms',
    subtitle: 'How payments, refunds, cancellations and payouts work on Book Bazar.',
    meta: {
      effectiveDate: '15 December 2026',
      version: '1.0',
      appliesTo: 'www.bookbazar.in and the Book Bazar mobile application',
      operator: 'VGM SOFT TECH, Coimbatore, Tamil Nadu, India',
    },
    sections: [
      {
        heading: '1. Scope',
        paragraphs: [
          'These Payment Terms apply to all purchases of eBooks, subscriptions, memberships, event or podcast access and any other paid services on Book Bazar, operated by VGM SOFT TECH. They form part of the Book Bazar Terms and Conditions.',
        ],
      },
      {
        heading: '2. Prices and currency',
        bullets: [
          'All prices are in Indian Rupees (INR) unless clearly stated otherwise.',
          'Prices include applicable taxes, including GST, unless shown separately at checkout. A tax invoice or receipt is available for each paid order.',
          'We may change prices, run promotions or discontinue offers at any time. The price shown at checkout when you place your order applies to that order.',
          'In case of an obvious pricing error, we may cancel the order and refund any amount paid.',
        ],
      },
      {
        heading: '3. Payment methods',
        paragraphs: [
          "We accept payment through our third-party payment gateway, which may include UPI, debit and credit cards, net banking and wallets, depending on availability. Payment details are entered on the secure gateway page and are processed under the gateway's own security standards (PCI DSS). Book Bazar does not store your full card number, CVV, UPI PIN or net-banking credentials.",
        ],
      },
      {
        heading: '4. Order confirmation and delivery',
        bullets: [
          'An order is confirmed only after your payment is successfully received and you see a confirmation screen or receive a confirmation message.',
          'Purchased eBooks are added to your Book Bazar library immediately or within a few minutes of confirmation.',
          'If you do not see your book within 30 minutes of a successful payment, write to us with your transaction ID and we will resolve it promptly.',
        ],
      },
      {
        heading: '5. Failed, pending and reversed payments',
        paragraphs: ['Sometimes money is debited from your account but the order is not completed (for example, due to network issues or a bank timeout). In such cases:'],
        bullets: [
          'The payment is treated as authorised but not completed. If the payment is not captured, it is automatically reversed to your original payment method by the payment gateway and your bank.',
          'Reversals typically take 5 to 7 working days, depending on your bank or payment provider. This timeline is controlled by banks and not by Book Bazar.',
          'If the payment was successful but your content was not delivered, we will either deliver it or refund the amount in full.',
          'If you are charged twice for the same order, the duplicate amount will be refunded to the original payment method.',
          'Please keep your transaction ID or bank statement entry to help us trace the payment quickly.',
        ],
      },
      {
        heading: '6. Refunds and cancellations',
        paragraphs: ['Because eBooks and digital content are delivered instantly and cannot be returned, the following applies:'],
        table: {
          headers: ['Situation', 'Refund position'],
          rows: [
            ['Payment debited but order failed', 'Full refund to the original payment method (auto-reversal or manual refund)'],
            ['Duplicate payment for the same item', 'Duplicate amount refunded in full'],
            ['Content not delivered or inaccessible due to a fault on our side that we cannot fix', 'Full refund, or replacement of the item at your choice'],
            ['File is materially different from its description, or corrupted', 'Refund or replacement after we verify the issue'],
            ['Change of mind after purchase or after you have opened or read the eBook', 'Not eligible for a refund'],
            ['Purchase of the wrong title by mistake, unopened, reported within 24 hours', 'Considered case by case, at our discretion'],
            ['Subscription or membership already in use', 'No refund for the period already used; you may cancel to stop future renewals'],
          ],
        },
        afterParagraphs: [
          'To request a refund, contact us within 7 days of the transaction with your registered email or mobile number, order or transaction ID, and a short description of the issue. Approved refunds are processed to the original payment method within 5 to 7 working days of approval, and may take additional time to appear in your bank statement. Refunds are not made in cash or to a different account.',
        ],
      },
      {
        heading: '7. Subscriptions and recurring payments',
        paragraphs: [
          'If we offer subscriptions or memberships, the plan, price, billing cycle and renewal terms will be shown before you pay. Unless you cancel before the renewal date, the plan may renew automatically where you have authorised recurring payment. Recurring payments are subject to the e-mandate rules set by the Reserve Bank of India, including advance notification and your right to cancel at any time through the app or by contacting us.',
        ],
      },
      {
        heading: '8. Coupons, offers and credits',
        paragraphs: [
          'Coupons and promotional offers are valid for limited periods, have no cash value, cannot be combined unless stated, and may be withdrawn if misused. Book Bazar credits, if any, are non-transferable and non-refundable except as required by law.',
        ],
      },
      {
        heading: '9. Chargebacks and disputes',
        paragraphs: [
          'Please contact us first so that we can resolve a payment problem quickly. If you raise a chargeback with your bank for a transaction that was successfully delivered, we may suspend access to your account and the related content until the dispute is resolved, and may share information with our payment gateway and bank to respond to the dispute.',
        ],
      },
      {
        heading: '10. Author and publisher payouts',
        paragraphs: [
          'Where authors or publishers sell on Book Bazar, payouts are made to the verified bank account on record after deduction of the agreed platform commission, payment gateway charges, applicable taxes (such as TDS and GST) and any refunds or chargebacks. Payout schedules, minimum thresholds and rates are set out in the applicable publisher agreement or listing terms.',
        ],
      },
      {
        heading: '11. Taxes',
        paragraphs: [
          'You are responsible for any taxes that apply to you in connection with your purchase beyond those we collect. GST invoices are issued as required by law. If you need a GST invoice in a business name, please provide your GSTIN at the time of purchase.',
        ],
      },
      {
        heading: '12. Fraud prevention',
        paragraphs: [
          'We and our payment partners may run checks to prevent fraud and unauthorised payments. We may delay, hold or cancel transactions we reasonably believe to be fraudulent or in breach of law or our Terms, and may report them to relevant authorities.',
        ],
      },
      {
        heading: '13. Limitation',
        paragraphs: [
          'Book Bazar is not responsible for delays, deductions or failures caused by your bank, card issuer, payment instrument, network provider or the payment gateway, beyond helping you trace and resolve them. Nothing in these Payment Terms limits your rights as a consumer under applicable law.',
        ],
      },
    ],
    contactRole: 'Payments & Support',
  },
]

export default function LegalPoliciesModal({ open, initialPolicy = 'terms', allowSwitch = false, onClose }) {
  const [activeId, setActiveId] = useState(initialPolicy)

  useEffect(() => {
    if (open) setActiveId(initialPolicy || 'terms')
  }, [open, initialPolicy])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const activePolicy = LEGAL_POLICIES.find((item) => item.id === (allowSwitch ? activeId : initialPolicy)) || LEGAL_POLICIES[0]

  return createPortal(
    <div className="bb-legal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={activePolicy.title}>
      <div className="bb-legal-modal" onClick={(event) => event.stopPropagation()}>
        <header className="bb-legal-head">
          <div className="bb-legal-head-left">
            <button type="button" className="bb-legal-back" onClick={onClose} aria-label="Back">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5" />
                <path d="m12 19-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h2>{activePolicy.title}</h2>
              <p>{activePolicy.subtitle}</p>
            </div>
          </div>
        </header>

        {allowSwitch && (
          <div className="bb-legal-tabs" role="tablist" aria-label="Legal documents">
            {LEGAL_POLICIES.map((policy) => (
              <button
                key={policy.id}
                type="button"
                role="tab"
                aria-selected={activePolicy.id === policy.id}
                className={`bb-legal-tab ${activePolicy.id === policy.id ? 'active' : ''}`}
                onClick={() => setActiveId(policy.id)}
              >
                {policy.label}
              </button>
            ))}
          </div>
        )}

        <div className="bb-legal-body bb-legal-doc-scroll">
          <div className="bb-legal-doc-inner">
          <div className="bb-legal-meta-grid">
            <div><span>Effective date</span><strong>{activePolicy.meta.effectiveDate}</strong></div>
            <div><span>Version</span><strong>{activePolicy.meta.version}</strong></div>
            <div><span>Applies to</span><strong>{activePolicy.meta.appliesTo}</strong></div>
            <div><span>Operator</span><strong>{activePolicy.meta.operator}</strong></div>
          </div>

          {activePolicy.sections.map((section) => (
            <section className="bb-legal-section" key={section.heading}>
              <h3>{section.heading}</h3>
              {section.paragraphs?.map((text, idx) => <p key={idx}>{text}</p>)}
              {section.bullets && (
                <ul>
                  {section.bullets.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
              )}
              {section.table && (
                <div className="bb-legal-table-wrap">
                  <table className="bb-legal-table">
                    <thead>
                      <tr>
                        {section.table.headers.map((header) => <th key={header}>{header}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => <td key={cIdx}>{cell}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {section.afterParagraphs?.map((text, idx) => <p key={`after-${idx}`}>{text}</p>)}
            </section>
          ))}

          <section className="bb-legal-section">
            <h3>Contact us</h3>
            <div className="bb-legal-table-wrap">
              <table className="bb-legal-table">
                <thead>
                  <tr><th>Detail</th><th>Information</th></tr>
                </thead>
                <tbody>
                  <tr><td>Name / designation</td><td>Mathiraagul R, Founder &amp; CEO ({activePolicy.contactRole})</td></tr>
                  <tr><td>Company</td><td>VGM SOFT TECH, Coimbatore, Tamil Nadu, India</td></tr>
                  <tr><td>Email</td><td>mathiraagul.ravichandran@vgmsofttech.com</td></tr>
                  <tr><td>Phone</td><td>+91 93456 15913</td></tr>
                  <tr><td>Website</td><td>www.bookbazar.in</td></tr>
                </tbody>
              </table>
            </div>
          </section>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
