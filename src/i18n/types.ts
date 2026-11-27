import type { BlogCategory } from '../data/blogPosts';
import type { KnownAppPage } from '../data/seoRoutes';
import type { ProxyDetectionResult, ProxySignalCode } from '../types/network';
import type { SupportedLang } from './localeDetection';

export interface LegalSectionBlock {
  heading: string;
  paragraphs?: string[];
  bullets?: Array<{ strong?: string; text: string }>;
}

export interface LocalizedBlogContent {
  title: string;
  readTime: string;
  author: string;
  summary: string;
  keyTakeaways: string[];
  sections: Array<{ heading: string; paragraphs: string[] }>;
}

export interface TranslationPack {
  meta: {
    lang: SupportedLang;
    intlLocale: string;
    dir: 'ltr' | 'rtl';
    nativeName: string;
  };
  seo: Record<
    Exclude<KnownAppPage, 'chrome-extension' | 'api'>,
    {
      title: string;
      description: string;
      keywords: string;
      breadcrumbLabel: string;
    }
  > &
    Partial<
      Record<
        'chrome-extension' | 'api',
        {
          title: string;
          description: string;
          keywords: string;
          breadcrumbLabel: string;
        }
      >
    >;
  nav: {
    speedTest: string;
    news: string;
    blog: string;
    about: string;
    contact: string;
    privacy: string;
    stopTest: string;
    newBadgeSuffix: string;
    homeAria: string;
    primaryNavAria: string;
    mobileNavAria: string;
    companyMenuAria: string;
  };
  pwa: {
    installApp: string;
    installAria: string;
    installIosAria: string;
    iosTitle: string;
    closeDialog: string;
    iosStep1Prefix: string;
    iosStep1Strong: string;
    iosStep1Suffix: string;
    iosStep2Prefix: string;
    iosStep2Strong: string;
    iosStep2Suffix: string;
    iosStep3: string;
    gotIt: string;
  };
  hero: {
    title: string;
    subtitle: string;
    speedUnitAria: string;
    autoTooltip: string;
    auto: string;
    lightMode: string;
    darkMode: string;
    switchToLight: string;
    switchToDark: string;
    exportPdf: string;
    exportingPdf: string;
    exportDisabledTitle: string;
    exportEnabledTitle: string;
  };
  duplicateModal: {
    title: string;
    closeDialog: string;
    body: string;
    notePrefix: string;
    secondCopy: string;
    noteSuffix: string;
    cancel: string;
    confirm: string;
  };
  speedStage: {
    startSpeedTest: string;
    yourSpeedIs: string;
    stopAria: string;
    startAria: string;
    retry: string;
    statusIdle: string;
    statusPing: string;
    statusDownload: string;
    statusUpload: string;
    statusComplete: string;
    statusStopped: string;
    statusError: string;
    uploadSpeed: string;
    peakPrefix: string;
    twoStreams: string;
    latencyAvgPing: string;
    minPrefix: string;
    probesSuffix: string;
    fiveProbes: string;
    jitter: string;
    consecutiveVariance: string;
    waitingRtt: string;
    autoTag: string;
  };
  proxy: {
    ariaLabel: string;
    categories: Record<ProxyDetectionResult['category'], string>;
    confidence: Record<ProxyDetectionResult['confidence'], string>;
    confidenceWord: string;
    signalSingular: string;
    signalPlural: string;
    noticeDesc: string;
    observedExitIp: string;
    relayOperator: string;
    exitLocationTz: string;
    detectedIndicators: string;
    unavailable: string;
    signalTemplates: Record<ProxySignalCode, string>;
  };
  diagnostics: {
    publicIpTitle: string;
    resolvingRoute: string;
    routeSuffix: string;
    updatedPrefix: string;
    unavailable: string;
    metadataUnavailable: string;
    copyIp: string;
    copiedIp: string;
    refresh: string;
    ipv46CardTitle: string;
    ipv46CardSubtitle: string;
    ipv4Label: string;
    ipv6Label: string;
    notDetected: string;
    ipv6NotDetected: string;
    ispLabel: string;
    asnLabel: string;
    locationLabel: string;
    proxyCheckLabel: string;
    resolving: string;
    inspecting: string;
    directConnectionNone: string;
    dnsCardTitle: string;
    dnsCardSubtitle: string;
    ptrLabel: string;
    noPtr: string;
    dohProbeLabel: string;
    probing: string;
    reachable: string;
    blockedOrUnreachable: string;
    dnsLatencyLabel: string;
    protocolLabel: string;
    checking: string;
    linkHintLabel: string;
    exposedNoMetrics: string;
    notExposed: string;
    timezoneLabel: string;
    copy: string;
    copied: string;
    capSuffix: string;
    rttSuffix: string;
    fetchError: string;
  };
  history: {
    title: string;
    subtitle: string;
    clearHistory: string;
    emptyText: string;
    colTime: string;
    colDownload: string;
    colUpload: string;
    colPing: string;
    colJitter: string;
    colPublicIp: string;
  };
  consent: {
    title: string;
    description: string;
    acceptAll: string;
    essentialOnly: string;
    cookieSettings: string;
  };
  footer: {
    byEcorzo: string;
    tagline: string;
    companyHeading: string;
    legalHeading: string;
    disclaimer: string;
    terms: string;
    cookiesPolicy: string;
    cookiesNotice: string;
    gdpr: string;
    privacy: string;
    copyrightSuffix: string;
    poweredBy: string;
    languageLabel: string;
    autoOption: string;
  };
  news: {
    eyebrow: string;
    updatedPrefix: string;
    title: string;
    filterPlaceholder: string;
    filterAria: string;
    refreshFeeds: string;
    refreshing: string;
    cachedBannerPrefix: string;
    retryLive: string;
    retrying: string;
    allSources: string;
    errorFallback: string;
    tryAgain: string;
    emptyText: string;
    showAll: string;
    newTag: string;
    readFullStory: string;
    recent: string;
    minutesAgo: string;
    hoursAgo: string;
  };
  blog: {
    eyebrow: string;
    articlesCountSuffix: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchAria: string;
    allLabel: string;
    hotNewsLabel: string;
    dailyHotNewsBadge: string;
    emptyText: string;
    resetFilters: string;
    newTag: string;
    readArticle: string;
    backToAllPrefix: string;
    backToAllSuffix: string;
    originalSourcePrefix: string;
    testConnectionNow: string;
    keyTakeaways: string;
    dailyReadTime: string;
    dailyAuthorPrefix: string;
    dailyTakeawayFeatured: string;
    dailyTakeawaySummaryPrefix: string;
    dailyTakeawayTip: string;
    dailySectionBriefingPrefix: string;
    dailyBriefingPara2: string;
    dailySectionActionTitle: string;
    dailyActionPara1: string;
    dailyActionPara2: string;
    categories: Record<BlogCategory, string>;
    posts: Record<string, LocalizedBlogContent>;
  };
  game: {
    internetRestored: string;
    offlineMode: string;
    connectionActive: string;
    playWhileWaiting: string;
    score: string;
    best: string;
    muteAria: string;
    unmuteAria: string;
    pauseAria: string;
    resumeAria: string;
    returnToSpeedTest: string;
    checking: string;
    checkConnection: string;
    canvasAria: string;
    title: string;
    subtitle: string;
    startGame: string;
    tapHint: string;
    paused: string;
    resume: string;
    gameOver: string;
    cleared: string;
    newBest: string;
    playAgain: string;
    backToSpeedTest: string;
    jump: string;
    fastDrop: string;
    desktopHintPrefix: string;
    desktopJump: string;
    desktopDrop: string;
    desktopPause: string;
  };
  faq: {
    tableTitle: string;
    tableSubtitle: string;
    readGuidesLink: string;
    colMetric: string;
    colMethod: string;
    colThreshold: string;
    colImpact: string;
    benchmarks: Array<{
      metric: string;
      method: string;
      optimal: string;
      standardUse: string;
    }>;
    faqTitle: string;
    faqSubtitle: string;
    newsLink: string;
    methodologyLink: string;
    gdprLink: string;
    items: Array<{
      question: string;
      answer: string;
    }>;
  };
  legal: {
    backToSpeedTest: string;
    effectiveDatePrefix: string;
    operatorLabel: string;
    lastUpdatedDateIso: string;
    about: {
      title: string;
      subtitle: string;
      sections: LegalSectionBlock[];
      closingTitle: string;
      closingIntro: string;
      closingGuidesLink: string;
      closingMid: string;
      closingNewsLink: string;
      closingOutro: string;
      closingContactLink: string;
    };
    contact: {
      title: string;
      subtitle: string;
      telephone: string;
      addressLabel: string;
      copy: string;
      copied: string;
      formHeading: string;
      sentTitle: string;
      sentBodyPrefix: string;
      sentBodySuffix: string;
      sendAnother: string;
      nameLabel: string;
      namePlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      messageLabel: string;
      messagePlaceholder: string;
      submitBtn: string;
      errMissing: string;
      errInvalidEmail: string;
    };
    privacy: {
      title: string;
      subtitle: string;
      sections: LegalSectionBlock[];
      googlePolicyLinkText: string;
      rightsPrefix: string;
      gdprLinkText: string;
      rightsSuffix: string;
    };
    disclaimer: {
      title: string;
      subtitle: string;
      sections: LegalSectionBlock[];
    };
    terms: {
      title: string;
      subtitle: string;
      sections: LegalSectionBlock[];
    };
    cookiesPolicy: {
      title: string;
      subtitle: string;
      sec1Title: string;
      sec1Body: string;
      sec2Title: string;
      colKey: string;
      colCategory: string;
      colPurpose: string;
      rows: Array<{ key: string; category: string; purpose: string }>;
      sec3Title: string;
      sec3Prefix: string;
      sec3Mid: string;
      cookiesNoticeLinkText: string;
      sec3OrVia: string;
      googleAdSettingsText: string;
    };
    cookiesNotice: {
      title: string;
      subtitle: string;
      sec1Title: string;
      sec1Body: string;
      activeTitle: string;
      currentSettingLabel: string;
      statusAll: string;
      statusEssential: string;
      statusUnset: string;
      savedBadge: string;
      acceptAllBtn: string;
      essentialOnlyBtn: string;
      sec2Title: string;
      sec2Body: string;
    };
    gdpr: {
      title: string;
      subtitle: string;
      sections: LegalSectionBlock[];
    };
  };
  pdf: {
    reportTitle: string;
    generated: string;
    unit: string;
    secondCopyBanner: string;
    sec1Title: string;
    downloadSpeed: string;
    uploadSpeed: string;
    avgPing: string;
    jitter: string;
    peak: string;
    sustained: string;
    min: string;
    probes: string;
    rttProbes: string;
    sec2Title: string;
    directClean: string;
    sec3Title: string;
    sec4Title: string;
    confidenceWord: string;
    pageOf: string;
    secondCopyShort: string;
    rowPrimaryIp: string;
    rowIpv4: string;
    rowIpv6: string;
    rowIsp: string;
    rowAsn: string;
    rowLocation: string;
    rowTimezone: string;
    rowPtr: string;
    rowDoh: string;
    rowProtocol: string;
    rowLinkHint: string;
    notDetected: string;
    noPtr: string;
    reachable: string;
    unreachable: string;
    notExposed: string;
    available: string;
    colTime: string;
    colDownload: string;
    colUpload: string;
    colPing: string;
    colJitter: string;
    colIp: string;
  };
}
