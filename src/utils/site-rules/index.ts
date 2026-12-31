import type { Settings, SiteMode } from '../../types';

export interface SiteRuleState {
    siteMode: SiteMode;
    blockList: string[];
    allowList: string[];
}

/**
 * Normalizes a raw URL or domain input into a clean lowercase hostname.
 * Strips protocol, credentials, port, path, query, hash, wildcard prefixes, and trailing dots.
 */
export function normalizeHost(raw: string): string {
    const trimmed = raw.trim().toLowerCase();
    if (!trimmed) return '';

    // Strip leading wildcard "*.example.com" or ".example.com"
    const withoutWildcard = trimmed.replace(/^\*?\./, '');
    if (!withoutWildcard) return '';

    const candidate = /^[a-z][a-z0-9+.-]*:\/\//.test(withoutWildcard)
        ? withoutWildcard
        : `https://${withoutWildcard}`;

    try {
        const parsed = new URL(candidate);
        const host = parsed.hostname.replace(/\.+$/, '');
        // Reject strings without valid hostname characters or accidental spaces
        if (!host || /[^a-z0-9.-]/.test(host) || host.includes('..')) {
            return '';
        }
        return host;
    } catch {
        return '';
    }
}

/**
 * Strips a leading "www." subdomain when creating a clean default site rule,
 * while keeping all other meaningful subdomains intact (e.g. "photos.google.com").
 */
export function toCanonicalRuleHost(hostname: string): string {
    const normalized = normalizeHost(hostname);
    return normalized.replace(/^www\.(?=[^.]+\.[^.]+$)/, '');
}

/**
 * Checks whether `hostname` equals `rule` or is a subdomain of `rule` (boundary-safe).
 * Example: rule "x.com" matches "x.com" and "pro.x.com", NEVER "500px.com" or "netflix.com".
 */
export function matchesHostRule(hostname: string, rule: string): boolean {
    const host = normalizeHost(hostname);
    const target = normalizeHost(rule);
    if (!host || !target) return false;
    return host === target || host.endsWith(`.${target}`);
}

/**
 * Evaluates whether the composition grid is allowed on `hostname` under current site rules.
 */
export function isHostAllowed(hostname: string, rules: SiteRuleState): boolean {
    const host = normalizeHost(hostname);
    if (!host) return rules.siteMode !== 'allow';

    if (rules.siteMode === 'block') {
        return !rules.blockList.some((rule) => matchesHostRule(host, rule));
    }
    if (rules.siteMode === 'allow') {
        return rules.allowList.some((rule) => matchesHostRule(host, rule));
    }
    return true;
}

/**
 * Computes the updated `{ siteMode, blockList, allowList }` patch to toggle grid
 * availability on `hostname` in a single click.
 */
export function toggleHostRule(
    hostname: string,
    current: Pick<Settings, 'siteMode' | 'blockList' | 'allowList'>,
): Pick<Settings, 'siteMode' | 'blockList' | 'allowList'> {
    const host = normalizeHost(hostname);
    if (!host) {
        return {
            siteMode: current.siteMode,
            blockList: current.blockList,
            allowList: current.allowList,
        };
    }

    const canonical = toCanonicalRuleHost(host);
    const currentlyAllowed = isHostAllowed(host, current);

    if (current.siteMode === 'all') {
        // Turning OFF on current site -> switch to Block List mode and block this domain
        const nextBlock = current.blockList.some((r) => matchesHostRule(host, r))
            ? current.blockList
            : [...current.blockList, canonical];
        return {
            siteMode: 'block',
            blockList: nextBlock,
            allowList: current.allowList,
        };
    }

    if (current.siteMode === 'block') {
        if (currentlyAllowed) {
            return {
                siteMode: 'block',
                blockList: [...current.blockList, canonical],
                allowList: current.allowList,
            };
        }
        // Unblock: remove every rule in blockList that currently blocks this host
        return {
            siteMode: 'block',
            blockList: current.blockList.filter(
                (rule) => !matchesHostRule(host, rule) && !matchesHostRule(rule, host),
            ),
            allowList: current.allowList,
        };
    }

    // siteMode === 'allow'
    if (currentlyAllowed) {
        return {
            siteMode: 'allow',
            blockList: current.blockList,
            allowList: current.allowList.filter(
                (rule) => !matchesHostRule(host, rule) && !matchesHostRule(rule, host),
            ),
        };
    }
    return {
        siteMode: 'allow',
        blockList: current.blockList,
        allowList: [...current.allowList, canonical],
    };
}
