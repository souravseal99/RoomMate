#!/usr/bin/env node

/**
 * RoomMate — Contributor Onboarding Assistant
 *
 * Usage:
 *   npm run onboard <issue_number> <username>
 *   npm run onboard 178 Khushi-agarwal1401
 *   npm run onboard (interactive prompt)
 */

import { execFileSync } from "node:child_process";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

async function main() {
  console.log("\n🏡 RoomMate — Contributor Onboarding Assistant\n");

  let issueNumber = process.argv[2]?.trim();
  let username = process.argv[3]?.trim();

  const rl = readline.createInterface({ input, output });

  try {
    if (!issueNumber) {
      issueNumber = (await rl.question("📌 Enter Issue Number: ")).trim();
    }
    if (!username) {
      username = (
        await rl.question("👤 Enter Contributor Username (without @): ")
      ).trim();
    }
  } finally {
    rl.close();
  }

  username = username.replace(/^@/, "");

  if (!issueNumber || isNaN(Number(issueNumber))) {
    console.error("❌ Error: A valid numeric issue number is required.");
    process.exit(1);
  }

  if (!username) {
    console.error("❌ Error: Contributor username is required.");
    process.exit(1);
  }

  console.log(`\n🔍 Verifying Issue #${issueNumber}...`);
  let issue;
  try {
    const rawIssue = execFileSync(
      "gh",
      ["issue", "view", issueNumber, "--json", "number,title,assignees,state"],
      { encoding: "utf8" },
    );
    issue = JSON.parse(rawIssue);
  } catch (err) {
    console.error(`❌ Could not fetch Issue #${issueNumber}:`, err.message);
    process.exit(1);
  }

  console.log(`📄 Title: "${issue.title}" (${issue.state})`);
  if (issue.assignees && issue.assignees.length > 0) {
    const current = issue.assignees.map((a) => a.login).join(", ");
    console.warn(
      `⚠️ Warning: Issue #${issueNumber} is already assigned to: ${current}`,
    );
  }

  // Check if contributor already has active assigned open issues
  console.log(`🔍 Checking open assignments for @${username}...`);
  try {
    const rawUserIssues = execFileSync(
      "gh",
      [
        "issue",
        "list",
        "--state",
        "open",
        "--assignee",
        username,
        "--json",
        "number,title",
      ],
      { encoding: "utf8" },
    );
    const userIssues = JSON.parse(rawUserIssues).filter(
      (i) => i.number !== Number(issueNumber),
    );

    if (userIssues.length > 0) {
      console.warn(
        `\n⚠️ [FAIR PLAY WARNING] @${username} is already assigned to:`,
      );
      for (const ui of userIssues) {
        console.warn(`   - #${ui.number}: "${ui.title}"`);
      }
      console.warn(
        "   RoomMate policy allows only 1 active issue per contributor.\n",
      );
    } else {
      console.log(
        `✅ Contributor @${username} has 0 active open issues. Eligible!`,
      );
    }
  } catch (e) {
    console.warn("Could not verify existing assignments:", e.message);
  }

  // 1. Assign to issue
  console.log(`\n🚀 Assigning @${username} to Issue #${issueNumber}...`);
  try {
    execFileSync(
      "gh",
      ["issue", "edit", issueNumber, "--add-assignee", username],
      {
        stdio: "inherit",
      },
    );
    console.log(
      `✅ Successfully assigned @${username} to Issue #${issueNumber}.`,
    );
  } catch (err) {
    console.error("❌ Failed to assign user:", err.message);
    process.exit(1);
  }

  // 2. Post welcoming onboarding message matching Sourav's signature
  const welcomeMessage = `Hey @${username} , welcome to Roommate and sure, lemme assign this to you. Here in Roommate we do try to follow each and every practice that's industry standard. Please go through (or feed your agent) the [Contribution guidelines](https://github.com/souravseal99/RoomMate/blob/develop/CONTRIBUTING.md) & [README](https://github.com/souravseal99/RoomMate/blob/develop/README.md) to have a really fun experience. As always, please feel free to reach out to me in case of any queries.

I've added the Roommate board and moved this one to 'TODO' status for you, once you start working on this, you can move the status accordingly 🤜🏼🤛🏼`;

  console.log("💬 Posting welcoming onboarding comment...");
  try {
    execFileSync(
      "gh",
      ["issue", "comment", issueNumber, "--body", welcomeMessage],
      {
        stdio: "inherit",
      },
    );
    console.log("✅ Posted onboarding comment.");
  } catch (err) {
    console.error("❌ Failed to post comment:", err.message);
  }

  console.log(
    `\n🎉 Done! Contributor @${username} is onboarded on Issue #${issueNumber}.\n`,
  );
}

main().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});
