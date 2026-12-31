import { describe, it, expect } from 'vitest';
import {
    isHostAllowed,
    matchesHostRule,
    normalizeHost,
    toCanonicalRuleHost,
    toggleHostRule,
} from './index';

describe('site-rules', () => {
    describe('normalizeHost', () => {
        it('strips protocol, port, path, query, hash and lowercases', () => {
            expect(normalizeHost('  HTTPS://WWW.Unsplash.com:8443/photos/abc?x=1#top ')).toBe(
                'www.unsplash.com',
            );
        });

        it('strips leading wildcard prefixes and trailing dots', () => {
            expect(normalizeHost('*.pinterest.com.')).toBe('pinterest.com');
            expect(normalizeHost('.behance.net')).toBe('behance.net');
        });

        it('returns empty string for invalid or empty inputs', () => {
            expect(normalizeHost('')).toBe('');
            expect(normalizeHost('   ')).toBe('');
            expect(normalizeHost('http://')).toBe('');
        });
    });

    describe('toCanonicalRuleHost', () => {
        it('strips leading www. on standard domains while keeping functional subdomains', () => {
            expect(toCanonicalRuleHost('www.unsplash.com')).toBe('unsplash.com');
            expect(toCanonicalRuleHost('photos.google.com')).toBe('photos.google.com');
        });
    });

    describe('matchesHostRule (boundary-safe domain matching)', () => {
        it('matches exact domain and subdomains', () => {
            expect(matchesHostRule('x.com', 'x.com')).toBe(true);
            expect(matchesHostRule('www.x.com', 'x.com')).toBe(true);
            expect(matchesHostRule('pro.x.com', 'x.com')).toBe(true);
        });

        it('never false-matches unrelated domains ending with the same suffix', () => {
            expect(matchesHostRule('500px.com', 'x.com')).toBe(false);
            expect(matchesHostRule('netflix.com', 'x.com')).toBe(false);
            expect(matchesHostRule('dropbox.com', 'x.com')).toBe(false);
            expect(matchesHostRule('wix.com', 'x.com')).toBe(false);
        });
    });

    describe('isHostAllowed', () => {
        it('allows everything in all mode', () => {
            expect(
                isHostAllowed('500px.com', {
                    siteMode: 'all',
                    blockList: ['500px.com'],
                    allowList: [],
                }),
            ).toBe(true);
        });

        it('blocks only exact/subdomain matches in block mode', () => {
            const rules = {
                siteMode: 'block' as const,
                blockList: ['x.com'],
                allowList: [],
            };
            expect(isHostAllowed('x.com', rules)).toBe(false);
            expect(isHostAllowed('www.x.com', rules)).toBe(false);
            expect(isHostAllowed('500px.com', rules)).toBe(true);
        });

        it('allows only exact/subdomain matches in allow mode', () => {
            const rules = {
                siteMode: 'allow' as const,
                blockList: [],
                allowList: ['behance.net'],
            };
            expect(isHostAllowed('www.behance.net', rules)).toBe(true);
            expect(isHostAllowed('dribbble.com', rules)).toBe(false);
        });
    });

    describe('toggleHostRule', () => {
        it('switches from all mode to block mode when disabling current site', () => {
            const patch = toggleHostRule('www.pinterest.com', {
                siteMode: 'all',
                blockList: [],
                allowList: [],
            });
            expect(patch).toEqual({
                siteMode: 'block',
                blockList: ['pinterest.com'],
                allowList: [],
            });
        });

        it('unblocks a subdomain when parent domain is in blockList', () => {
            const patch = toggleHostRule('www.pinterest.com', {
                siteMode: 'block',
                blockList: ['pinterest.com', 'facebook.com'],
                allowList: [],
            });
            expect(patch.blockList).toEqual(['facebook.com']);
        });

        it('adds and removes host cleanly in allow mode', () => {
            const added = toggleHostRule('www.unsplash.com', {
                siteMode: 'allow',
                blockList: [],
                allowList: [],
            });
            expect(added.allowList).toEqual(['unsplash.com']);

            const removed = toggleHostRule('www.unsplash.com', added);
            expect(removed.allowList).toEqual([]);
        });
    });
});
