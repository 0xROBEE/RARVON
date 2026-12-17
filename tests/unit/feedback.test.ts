import { describe, expect, it } from 'vitest';
import { feedbackLinks } from '../../src/components/FeedbackButton';
import { feedbackEmail, projectRepo } from '../../src/lib/supportConfig';

describe('feedbackLinks', () => {
  it('uses the maintainer email and formats a Bug Report mailto link with CRLF body', () => {
    const links = feedbackLinks('bug', 'PDF Merge', 'https://rarvon.example/tools/pdf/merge', 'TestBrowser/1.0');
    expect(feedbackEmail).toBe('0xrobee@gmail.com');
    expect(links.email).toBeTruthy();

    const url = new URL(links.email!);
    expect(url.protocol).toBe('mailto:');
    expect(url.pathname).toBe('0xrobee@gmail.com');
    expect(url.searchParams.get('subject')).toBe('Bug Report - Rarvon (PDF Merge)');

    const body = url.searchParams.get('body') ?? '';
    expect(body).toContain('What happened?');
    expect(body).toContain('What did you expect to happen?');
    expect(body).toContain('How can I make it happen again?');
    expect(body).toContain('Page: https://rarvon.example/tools/pdf/merge');
    expect(body).toContain('Browser: TestBrowser/1.0');
    expect(body).toContain('\r\n');
  });

  it('uses general Bug Report subject when no tool name is provided and preserves GitHub issue link', () => {
    const links = feedbackLinks('bug', undefined, 'https://rarvon.example/about', 'TestBrowser/1.0');
    const mailUrl = new URL(links.email!);
    expect(mailUrl.searchParams.get('subject')).toBe('Bug Report - Rarvon');

    const ghUrl = new URL(links.github);
    expect(links.github.startsWith(`${projectRepo}/issues/new?`)).toBe(true);
    expect(ghUrl.searchParams.get('title')).toBe('Bug report');
    expect(ghUrl.searchParams.get('body')).toContain('Page: https://rarvon.example/about');
  });
});
