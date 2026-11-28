import type { BlogFaq, BlogSection } from './blogPosts';

/**
 * Long-form additions for the evergreen guides.
 *
 * Search Console showed these guides ranking on page 3+ with ~200–300 words each.
 * The extra sections give each guide enough depth to answer the query fully, and the
 * FAQs are written answer-first so AI search engines (Google AI Overviews, ChatGPT,
 * Perplexity, Claude) can quote them directly. FAQs are also emitted as FAQPage JSON-LD.
 */
export interface BlogPostExtra {
  readTime: string;
  updatedDateIso: string;
  sections: BlogSection[];
  faqs: BlogFaq[];
}

const UPDATED = '2026-11-28';

export const BLOG_POST_EXTRAS: Record<string, BlogPostExtra> = {
  'why-real-world-download-speed-differs-from-advertised-plan': {
    readTime: '8 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: How Much Speed Should You Actually Get?',
        paragraphs: [
          'On a healthy wired connection you should see roughly 85–95% of your advertised plan speed in Mbps. On Wi-Fi, 50–80% is normal depending on distance, walls, and the Wi-Fi standard your devices support. If a wired test regularly shows less than 70% of your plan at different times of day, the bottleneck is usually your ISP or modem rather than your home network.',
          'To convert Mbps to MB/s, divide by 8. A 100 Mbps plan tops out near 12.5 MB/s, a 500 Mbps plan near 62.5 MB/s, and a 1 Gbps plan near 125 MB/s before protocol overhead.',
        ],
      },
      {
        heading: 'The Most Common Causes of Slow Download Speed',
        paragraphs: [
          'Wi-Fi is the number one cause. The 2.4 GHz band is crowded by neighbours, Bluetooth, and microwaves, and it rarely delivers more than 50–100 Mbps in real use. Moving to 5 GHz or 6 GHz (Wi-Fi 6E/7), or testing over Ethernet, removes most of that loss.',
          'Old hardware is the second. A router or laptop with only Fast Ethernet ports caps every test at about 94 Mbps, and older Wi-Fi 4 (802.11n) adapters struggle to pass 150 Mbps. Peak-hour congestion between 7 pm and 11 pm, background cloud backups, game updates, and VPN encryption overhead account for most of the remaining gap.',
        ],
      },
      {
        heading: 'How to Run a Fair Speed Test',
        paragraphs: [
          'Plug a laptop into the router with an Ethernet cable, pause downloads and streaming on other devices, disconnect any VPN, and run the test three times a few minutes apart. Repeat the same steps in the evening. If the wired result is close to your plan but Wi-Fi is far lower, upgrade or reposition your router. If the wired result is also low, save the PDF report from TestLine and share it with your ISP when you open a support ticket.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why is my download speed lower than what I pay for?',
        answer:
          'ISPs advertise maximum line rates in megabits per second, while real throughput loses 5–10% to protocol overhead and often much more to Wi-Fi interference, old routers, peak-hour congestion, or background downloads. Test over Ethernet to separate home-network problems from ISP problems.',
      },
      {
        question: 'Is 100 Mbps the same as 100 MB/s?',
        answer:
          'No. 100 Mbps (megabits per second) equals about 12.5 MB/s (megabytes per second) because one byte contains eight bits. Browsers and download managers usually show MB/s, while ISPs advertise Mbps.',
      },
      {
        question: 'What is a good download speed for streaming and working from home?',
        answer:
          'About 25 Mbps per 4K stream, 5–10 Mbps per HD video call, and 100 Mbps or more for a household of three or four heavy users. Upload speed of at least 10 Mbps keeps video calls and cloud backups smooth.',
      },
      {
        question: 'Why is my speed test faster on Ethernet than on Wi-Fi?',
        answer:
          'Ethernet has no radio interference, no signal loss through walls, and full-duplex links. Wi-Fi shares airtime with every nearby device and network, so it almost always measures lower than a wired connection on the same plan.',
      },
    ],
  },

  'ping-vs-jitter-what-ruins-video-calls-and-gaming': {
    readTime: '8 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: What Are Good Ping and Jitter Values?',
        paragraphs: [
          'For gaming and video calls, aim for ping under 30 ms and jitter under 10 ms. Ping of 30–60 ms is fine for most calls and casual gaming. Above 100 ms you will notice delay, and jitter above 25–30 ms causes robotic audio, frozen video frames, and rubber-banding in games even when ping looks acceptable.',
        ],
      },
      {
        heading: 'What Is Bufferbloat and How Do You Spot It?',
        paragraphs: [
          'Bufferbloat happens when your router or modem queues too many packets while the connection is busy. Idle (unloaded) ping might be 15 ms, but as soon as someone starts a large upload or download, ping jumps to 150 ms or more. That spike is why a call drops the moment a family member starts a cloud backup.',
          'Compare your unloaded ping with the latency you see while the download and upload stages of a speed test are running. A rise of more than 30–50 ms under load is a clear sign of bufferbloat.',
        ],
      },
      {
        heading: 'How to Reduce Ping and Jitter',
        paragraphs: [
          'Use Ethernet for gaming consoles and work PCs, since Wi-Fi retransmissions are a major source of jitter. Enable Smart Queue Management (SQM), often called fq_codel, CAKE, or "Adaptive QoS", on your router and set it slightly below your measured speeds. Schedule backups and large updates outside call hours, and pick game servers in your own region. If high jitter persists over Ethernet with nothing else running, the problem is likely on the ISP line and worth reporting.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is the difference between ping and jitter?',
        answer:
          'Ping is the average round-trip time for a packet to reach a server and return, measured in milliseconds. Jitter is how much that time varies from packet to packet. Low ping with high jitter still feels choppy because packets arrive unevenly.',
      },
      {
        question: 'What is a good ping for online gaming?',
        answer:
          'Under 20–30 ms is excellent for competitive gaming, 30–60 ms is good, 60–100 ms is playable for most games, and above 100 ms causes noticeable lag.',
      },
      {
        question: 'Why does my ping spike when someone else is downloading?',
        answer:
          'That is bufferbloat: the router queues the download traffic and your game or call packets wait behind it. Enabling SQM or QoS on the router keeps latency low under load.',
      },
      {
        question: 'Does more bandwidth fix high ping?',
        answer:
          'Not by itself. Ping depends on distance to the server, routing, Wi-Fi quality, and queueing. A faster plan helps only if your current line is saturated by other traffic.',
      },
    ],
  },

  'ipv4-vs-ipv6-why-dual-stack-networks-matter': {
    readTime: '8 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: What Is Dual-Stack IPv4/IPv6?',
        paragraphs: [
          'A dual-stack network gives every device both an IPv4 address and an IPv6 address at the same time. Your browser then uses whichever protocol works best for each website, usually preferring IPv6 when the site supports it. Dual-stack is the standard way ISPs are moving to IPv6 without breaking older IPv4-only services.',
        ],
      },
      {
        heading: 'IPv4 vs IPv6 at a Glance',
        paragraphs: [
          'IPv4 addresses are 32 bits long and look like 203.0.113.25, giving about 4.3 billion possible addresses, which ran out years ago. IPv6 addresses are 128 bits long and look like 2001:db8:85a3::8a2e:370:7334, offering enough space for every device to have its own globally routable address.',
          'Because IPv4 is scarce, many ISPs place customers behind carrier-grade NAT (CGNAT), where hundreds of homes share one public IPv4 address. IPv6 avoids that sharing, which can improve gaming NAT types, peer-to-peer connections, and remote access to home devices.',
        ],
      },
      {
        heading: 'How to Check Whether You Have IPv6',
        paragraphs: [
          'Run a check on TestLine: if an IPv6 address appears next to your IPv4 address, your connection is dual-stack. If only IPv4 shows, your ISP, router, or VPN is not providing IPv6. Many routers have IPv6 turned off by default, so look for an "IPv6" or "DHCPv6 / SLAAC" option in the router settings before contacting your ISP.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is IPv6 faster than IPv4?',
        answer:
          'Often slightly, because IPv6 avoids carrier-grade NAT and can take more direct routes, but the difference is usually a few milliseconds. The bigger benefits are fewer NAT problems and direct device reachability.',
      },
      {
        question: 'Should I disable IPv6?',
        answer:
          'Usually no. Disabling IPv6 can slow down some sites and break features. The exception is an old VPN client that does not tunnel IPv6, where disabling it prevents IPv6 leaks.',
      },
      {
        question: 'What is CGNAT and how do I know if I am behind it?',
        answer:
          'CGNAT (carrier-grade NAT) means your ISP shares one public IPv4 address among many customers. If the WAN IPv4 shown in your router starts with 100.64 to 100.127, or differs from the public IP shown on TestLine, you are behind CGNAT.',
      },
    ],
  },

  'public-ip-vs-private-ip-and-reverse-dns-ptr': {
    readTime: '7 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: Public IP vs Private IP',
        paragraphs: [
          'Your public IP address is the address websites see, assigned by your ISP to your router or mobile connection. Your private IP address is the internal address your router gives each device on your home network, typically in the 192.168.x.x, 10.x.x.x, or 172.16–31.x.x ranges. Private addresses cannot be reached directly from the internet.',
        ],
      },
      {
        heading: 'How to Find Each Address',
        paragraphs: [
          'To find your public IP, open TestLine and start a check: it shows your public IPv4 and IPv6 addresses with copy buttons. To find a private IP, use your device settings: on Windows run "ipconfig" in Command Prompt, on macOS open System Settings > Network, on Android or iPhone open the Wi-Fi network details.',
          'Most home connections use dynamic public IPs that can change when the router restarts or the ISP lease expires. Businesses that host servers or need allow-listing usually pay for a static public IP.',
        ],
      },
      {
        heading: 'What Reverse DNS (PTR) Tells You',
        paragraphs: [
          'A PTR record maps an IP address back to a hostname. Residential connections often return hostnames that include the ISP name and sometimes the region, such as a cable or fibre pool name. Hosting providers return datacenter-style names. That is why a PTR lookup is a quick way to confirm which network and type of connection an IP belongs to.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is my public IP address?',
        answer:
          'It is the IPv4 or IPv6 address your ISP assigns to your connection, visible to every website you visit. Open testline.net and start a check to see both your public IPv4 and IPv6 addresses.',
      },
      {
        question: 'Can someone find my location from my public IP?',
        answer:
          'Only approximately. An IP reveals your ISP and usually the region or city it is registered to, not your street address. Exact subscriber details are held by the ISP and released only through legal processes.',
      },
      {
        question: 'What is a PTR record?',
        answer:
          'A PTR (pointer) record is a reverse DNS entry that maps an IP address to a hostname. It is set by whoever controls the IP block, usually the ISP or hosting provider.',
      },
    ],
  },

  'spot-fake-your-ip-has-been-compromised-scams': {
    readTime: '7 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: Is a "Your IP Has Been Compromised" Pop-up Real?',
        paragraphs: [
          'No. Websites can see your public IP address on every visit, so showing it back to you proves nothing about a hack. These pop-ups are scareware designed to make you install a fake antivirus, buy a VPN through an affiliate link, call a fake support number, or allow browser notifications that deliver more scams.',
        ],
      },
      {
        heading: 'Red Flags of an IP Scam Pop-up',
        paragraphs: [
          'Countdown timers, flashing red warnings, loud alarms, claims that your device is "infected" from a web page, logos of Microsoft, Apple, or your ISP on a random domain, and a phone number to call are all signs of a scam. Real operating system warnings never appear inside a web page and never ask you to phone support.',
        ],
      },
      {
        heading: 'What to Do If You Clicked',
        paragraphs: [
          'Close the tab or force-quit the browser. If you allowed notifications, remove the site under your browser settings for site permissions. If you installed software, uninstall it and run your built-in security tool, such as Windows Security or XProtect on macOS. If you gave remote access or payment details, disconnect the device from the internet, change your passwords from another device, and call your bank using the number on your card.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can a website hack me just by knowing my IP address?',
        answer:
          'Practically no. Every website you visit sees your IP. Attacks need an exposed vulnerable service or your interaction, such as installing malware. Keeping your router firmware and devices updated covers the realistic risks.',
      },
      {
        question: 'How do I stop scam pop-ups in Chrome?',
        answer:
          'Open Chrome Settings > Privacy and security > Site settings > Notifications and remove unknown sites, enable Safe Browsing, and remove any unfamiliar extensions.',
      },
      {
        question: 'Should I call the number in a virus warning pop-up?',
        answer:
          'Never. Legitimate companies do not display phone numbers in browser warnings. Those numbers connect to tech-support scammers who ask for remote access or payment.',
      },
    ],
  },

  'ip-spoofing-header-fraud-and-residential-proxy-scams': {
    readTime: '7 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: What Is IP Spoofing?',
        paragraphs: [
          'IP spoofing means forging the source address of network packets so they appear to come from someone else. It is mostly used in denial-of-service attacks, because a spoofed sender cannot receive replies. On the web, "spoofing" more often means faking HTTP headers such as X-Forwarded-For, or renting residential proxies so automated traffic looks like it comes from real homes.',
        ],
      },
      {
        heading: 'How Residential Proxy Networks Recruit Devices',
        paragraphs: [
          'Some free VPNs, "earn money by sharing bandwidth" apps, smart TV apps, and browser extensions quietly turn your connection into an exit node. Strangers then route scraping, ticket bots, account takeover attempts, or ad fraud through your IP. You may notice extra CAPTCHAs, blocked accounts, or abuse complaints from your ISP.',
          'Check installed apps and browser extensions for anything that mentions bandwidth sharing, uninstall free VPNs from unknown developers, and look at your router traffic statistics for devices sending data when idle.',
        ],
      },
      {
        heading: 'How Websites Defend Against Header Fraud',
        paragraphs: [
          'Sites should only trust forwarding headers set by their own load balancer or CDN, never values supplied directly by the client. Combining the real connecting IP with ASN classification, TLS fingerprinting, and rate limits catches most spoofed or proxied traffic.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can someone use my IP address?',
        answer:
          'They cannot take over your IP remotely, but malicious apps on your devices can route other people\'s traffic through your connection as a residential proxy. Removing bandwidth-sharing apps and unknown extensions stops this.',
      },
      {
        question: 'What is a residential proxy?',
        answer:
          'A residential proxy routes traffic through a real home internet connection so it looks like a normal user. Legitimate providers pay consenting users, but many networks are built from apps that hide the feature in their terms.',
      },
      {
        question: 'Is the X-Forwarded-For header reliable?',
        answer:
          'Only when it is added by infrastructure you control. Clients can send any value they like, so servers must ignore client-supplied X-Forwarded-For values.',
      },
    ],
  },

  'how-ip-geolocation-works-and-why-city-is-wrong': {
    readTime: '8 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: How Does IP Geolocation Work?',
        paragraphs: [
          'IP geolocation databases estimate location by combining regional internet registry records (ARIN, RIPE NCC, APNIC, LACNIC, AFRINIC), ISP-published geofeeds, network latency measurements, and data from apps and Wi-Fi signals. The result is reliable at country level (around 95–99%), reasonable at region level, and often wrong at city level, especially on mobile networks.',
        ],
      },
      {
        heading: 'Why Your IP Shows the Wrong City',
        paragraphs: [
          'ISPs often route traffic for a whole region through one hub, so every customer appears to be in the hub city. Mobile carriers hand out IP addresses from large pools that can sit hundreds of kilometres away. VPNs, iCloud Private Relay, and corporate networks show the location of the exit server instead of yours. And when an ISP moves address blocks between regions, databases can take weeks to catch up.',
        ],
      },
      {
        heading: 'How to Fix an Incorrect IP Location',
        paragraphs: [
          'Most geolocation providers, including MaxMind, IPinfo, and Google, accept correction requests through a form on their website. ISPs can also publish an RFC 8805 geofeed that databases read automatically. For Google services specifically, signing in and allowing precise location in your browser overrides IP-based guesses.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How accurate is IP geolocation?',
        answer:
          'Country-level accuracy is typically 95–99%. City-level accuracy varies widely, often 50–80% within about 50 km for fixed broadband and much lower for mobile networks and VPNs.',
      },
      {
        question: 'Can my IP address reveal my home address?',
        answer:
          'No. Public geolocation databases only estimate the city or region. Only your ISP can link an IP to a subscriber address, and it releases that information only through legal processes.',
      },
      {
        question: 'Why does Google think I am in another city?',
        answer:
          'Google may be using your IP location, which often points to your ISP\'s regional hub. Allowing precise location in your browser or updating your Google account location corrects it.',
      },
    ],
  },

  'timezone-mismatch-and-isp-routing-explained': {
    readTime: '7 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: What Is a Timezone Mismatch?',
        paragraphs: [
          'A timezone mismatch happens when the timezone set on your device does not match the timezone associated with your public IP address. Fraud systems and streaming services treat it as a hint that traffic is going through a VPN or proxy, because the device clock usually reflects where the person really is.',
        ],
      },
      {
        heading: 'Common Innocent Causes',
        paragraphs: [
          'Travellers who keep their home timezone, laptops set to UTC, users near timezone borders, and mobile carriers that route traffic through a hub in another region all trigger mismatches without any VPN. Anycast networks and CDNs can also make the network path look like it starts elsewhere.',
        ],
      },
      {
        heading: 'How to Avoid False VPN Flags',
        paragraphs: [
          'Turn on automatic timezone in your device settings so it follows your real location. If you use a VPN, choose a server in your own country, or set your device timezone to match the server region while connected. If a bank or streaming service still blocks you, disconnect the VPN and contact their support from your normal connection.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can websites see my timezone?',
        answer:
          'Yes. Any website can read your device timezone through JavaScript, for example with Intl.DateTimeFormat, without asking for permission.',
      },
      {
        question: 'Why do streaming services say I am using a VPN when I am not?',
        answer:
          'Your IP may belong to a range flagged as hosting or proxy, your ISP may route through another region, or your device timezone may not match your IP location. Restarting the router for a new IP and enabling automatic timezone often helps.',
      },
      {
        question: 'Does a VPN change my timezone?',
        answer:
          'No. A VPN changes your public IP, but your device keeps its own timezone setting, which is why mismatches are a common VPN detection signal.',
      },
    ],
  },

  'how-websites-detect-vpn-proxy-and-datacenter-ips': {
    readTime: '8 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: How Do Websites Know I Am Using a VPN?',
        paragraphs: [
          'Websites check whether your IP belongs to a hosting or VPN provider (ASN classification), compare it with commercial VPN and proxy blocklists, look at reverse DNS hostnames, and compare your device timezone and language with the IP location. Many simultaneous logins from one IP are another strong signal, because commercial VPN exit IPs are shared by many users.',
        ],
      },
      {
        heading: 'Datacenter vs Residential IPs',
        paragraphs: [
          'Datacenter IPs belong to cloud and hosting companies such as AWS, Google Cloud, DigitalOcean, or OVH. Very few real households browse from them, so streaming services and banks flag them quickly. Residential IPs belong to consumer ISPs and are rarely blocked, which is why abusive proxy networks try hard to obtain them.',
        ],
      },
      {
        heading: 'What to Do If You Are Wrongly Flagged',
        paragraphs: [
          'Disconnect any VPN, proxy extension, or privacy relay and run a check on TestLine. If your ISP name appears correctly and no VPN signals are triggered, the block is likely due to an outdated database entry. Ask the website\'s support team to review it, and report the error to IP intelligence providers such as IPinfo or MaxMind.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can websites detect a VPN?',
        answer:
          'Most can detect commercial VPNs because their exit IPs belong to known hosting networks and are shared by many users. Detection is less reliable for private VPNs hosted on residential connections.',
      },
      {
        question: 'Why does Netflix or my bank block my VPN?',
        answer:
          'Streaming services enforce regional licensing, and banks limit fraud risk, so both block IP ranges belonging to VPN and hosting providers.',
      },
      {
        question: 'What is an ASN?',
        answer:
          'An Autonomous System Number identifies the network that owns an IP range, such as a consumer ISP, mobile carrier, or cloud provider. It is the single strongest signal for telling residential and datacenter IPs apart.',
      },
    ],
  },

  'vpn-dns-leaks-ipv6-leaks-and-split-tunneling-check': {
    readTime: '8 min read',
    updatedDateIso: UPDATED,
    sections: [
      {
        heading: 'Quick Answer: How to Test for a VPN Leak',
        paragraphs: [
          'Connect your VPN, then check three things: your public IPv4 address belongs to the VPN, your IPv6 address either belongs to the VPN or is not shown at all, and the ISP/ASN shown is the VPN provider rather than your home ISP. If your real ISP or real IPv6 appears anywhere, traffic is leaking outside the tunnel.',
        ],
      },
      {
        heading: 'How to Fix DNS and IPv6 Leaks',
        paragraphs: [
          'Turn on the "IPv6 leak protection", "block IPv6", or "kill switch" option in your VPN app. If your VPN does not support IPv6 at all, disable IPv6 on the network adapter while connected. Enable the VPN\'s own DNS servers or DNS leak protection, and turn off browser "secure DNS" settings that point to your ISP. WireGuard-based protocols generally handle IPv6 and DNS more cleanly than older setups.',
        ],
      },
      {
        heading: 'Split Tunneling: Useful but Easy to Misconfigure',
        paragraphs: [
          'Split tunneling sends only selected apps or sites through the VPN while everything else uses your normal connection. It is handy for local printers, banking apps, or games, but if your browser is on the excluded list, every site sees your real IP. Review the split tunneling list after each VPN app update, since updates sometimes reset it.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is a DNS leak?',
        answer:
          'A DNS leak happens when your device sends domain lookups to your ISP\'s DNS server instead of through the VPN tunnel, revealing the sites you visit to your ISP even while the VPN is connected.',
      },
      {
        question: 'What is an IPv6 leak?',
        answer:
          'An IPv6 leak occurs when a VPN only tunnels IPv4 traffic and your browser connects to IPv6-enabled sites directly through your ISP, exposing your real IPv6 address and location.',
      },
      {
        question: 'Does a VPN kill switch prevent leaks?',
        answer:
          'A kill switch blocks traffic if the VPN disconnects, which prevents leaks during drops. It does not always stop IPv6 or DNS leaks while connected, so enable those protections separately.',
      },
    ],
  },
};
