import { NextRequest, NextResponse } from 'next/server';

interface SyncRequest {
  githubHandle?: string;
  leetcodeHandle?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body: SyncRequest = await req.json();
    const { githubHandle, leetcodeHandle } = body;

    let githubResult: {
      username: string;
      publicRepos: number;
      languages: string[];
      topics: string[];
      lastSyncedAt: string;
    } | null = null;

    let leetcodeResult: {
      username: string;
      totalSolved: number;
      easySolved: number;
      mediumSolved: number;
      hardSolved: number;
      topTags: string[];
      lastSyncedAt: string;
    } | null = null;

    // 1. Fetch GitHub data if handle provided
    if (githubHandle && githubHandle.trim()) {
      // Clean handle in case user pasted full URL
      let cleanGh = githubHandle.trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/.*$/, '').replace(/^@/, '');
      if (cleanGh) {
        try {
          const userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(cleanGh)}`, {
            headers: {
              'User-Agent': 'EventRoute-Campus-Sync/1.0',
              'Accept': 'application/vnd.github.v3+json'
            },
            next: { revalidate: 300 }
          });

          if (userRes.ok) {
            const userData = await userRes.json();
            const reposRes = await fetch(
              `https://api.github.com/users/${encodeURIComponent(cleanGh)}/repos?sort=updated&per_page=30`,
              {
                headers: {
                  'User-Agent': 'EventRoute-Campus-Sync/1.0',
                  'Accept': 'application/vnd.github.v3+json'
                },
                next: { revalidate: 300 }
              }
            );

            const languagesSet = new Set<string>();
            const topicsSet = new Set<string>();

            if (reposRes.ok) {
              const reposData = await reposRes.json();
              if (Array.isArray(reposData)) {
                reposData.forEach((repo: any) => {
                  if (repo.language && typeof repo.language === 'string') {
                    languagesSet.add(repo.language);
                  }
                  if (Array.isArray(repo.topics)) {
                    repo.topics.forEach((t: string) => topicsSet.add(t));
                  }
                });
              }
            }

            githubResult = {
              username: userData.login || cleanGh,
              publicRepos: userData.public_repos ?? languagesSet.size,
              languages: Array.from(languagesSet),
              topics: Array.from(topicsSet).slice(0, 15),
              lastSyncedAt: new Date().toISOString()
            };
          } else {
            console.warn(`GitHub user ${cleanGh} not found (Status: ${userRes.status})`);
          }
        } catch (err) {
          console.error('Error fetching GitHub profile:', err);
        }
      }
    }

    // 2. Fetch LeetCode data if handle provided
    if (leetcodeHandle && leetcodeHandle.trim()) {
      let cleanLc = leetcodeHandle.trim().replace(/^https?:\/\/(www\.)?leetcode\.com\/(u\/)?/i, '').replace(/\/.*$/, '').replace(/^@/, '');
      if (cleanLc) {
        try {
          const query = `query getUserProfile($username: String!) {
            matchedUser(username: $username) {
              username
              submitStats: submitStatsGlobal {
                acSubmissionNum {
                  difficulty
                  count
                }
              }
              tagProblemCounts {
                advanced {
                  tagName
                  problemsSolved
                }
                intermediate {
                  tagName
                  problemsSolved
                }
                fundamental {
                  tagName
                  problemsSolved
                }
              }
            }
          }`;

          const lcRes = await fetch('https://leetcode.com/graphql', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
              'Referer': 'https://leetcode.com'
            },
            body: JSON.stringify({
              query,
              variables: { username: cleanLc }
            }),
            next: { revalidate: 300 }
          });

          if (lcRes.ok) {
            const lcData = await lcRes.json();
            const matchedUser = lcData?.data?.matchedUser;
            if (matchedUser) {
              let total = 0;
              let easy = 0;
              let medium = 0;
              let hard = 0;

              const acList = matchedUser.submitStats?.acSubmissionNum || [];
              acList.forEach((item: { difficulty: string; count: number }) => {
                if (item.difficulty === 'All') total = item.count;
                if (item.difficulty === 'Easy') easy = item.count;
                if (item.difficulty === 'Medium') medium = item.count;
                if (item.difficulty === 'Hard') hard = item.count;
              });

              const tags: string[] = [];
              const tagCounts = matchedUser.tagProblemCounts;
              if (tagCounts) {
                const combined = [
                  ...(tagCounts.advanced || []),
                  ...(tagCounts.intermediate || []),
                  ...(tagCounts.fundamental || [])
                ];
                // Sort by solved count desc
                combined.sort((a: any, b: any) => (b.problemsSolved || 0) - (a.problemsSolved || 0));
                combined.slice(0, 10).forEach((t: any) => {
                  if (t.tagName && !tags.includes(t.tagName)) tags.push(t.tagName);
                });
              }

              leetcodeResult = {
                username: matchedUser.username || cleanLc,
                totalSolved: total,
                easySolved: easy,
                mediumSolved: medium,
                hardSolved: hard,
                topTags: tags,
                lastSyncedAt: new Date().toISOString()
              };
            }
          }
        } catch (err) {
          console.error('Error fetching LeetCode profile:', err);
        }
      }
    }

    return NextResponse.json({
      success: true,
      github: githubResult,
      leetcode: leetcodeResult
    });
  } catch (error) {
    console.error('API /api/sync-profile error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process sync request' },
      { status: 500 }
    );
  }
}
