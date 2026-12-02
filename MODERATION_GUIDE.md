# Moderation Guide

For Integrity Rising moderators. Keep it kind, fair, and consistent.

## Principles
- Protect people first, then the community.
- Assume good intent when it's unclear, but act on harm.
- Treat every member the same way.
- Keep reports and reporters private.

## Checking reports (do this daily)
1. Open the Firebase console, then **Firestore Database, then Data**.
2. Open the **reports** collection. Each report has a `postId`.
3. Open **posts**, find that post ID, and read it.
4. Decide what to do (see below).

## Hiding a post
In the post's document, change `isHidden` from `false` to `true`. The post disappears from the app right away, and you can undo it by changing it back.

## What to do
| Situation | Action |
|---|---|
| Mild unkindness or put-down | Hide the post and send a friendly warning |
| Repeated rule-breaking | Hide posts and suspend the account |
| Hate, harassment, threats | Hide the post and ban the account |
| Spam or scams | Hide the post and ban the account |
| Sexual content | Hide the post and ban the account |
| Illegal content, especially anything involving minors | Hide the post, ban the account, and report to law enforcement. For child exploitation, report to the NCMEC CyberTipline at report.cybertip.org |

## Suspending or banning an account
Open **Authentication, then Users**, find the person, tap the **⋮ menu**, and choose **Disable account**.

## Someone posts about hurting themselves
Don't ignore it and don't shame them. Hide the post if it describes methods. Reach out privately if you can, with kindness, and point them to 911 or 988 (Suicide & Crisis Lifeline, call or text). You are not a crisis counselor, and you don't have to act like one.

## Deletion and data requests
Verify the person through the email on the account. Then delete their account in **Authentication**, delete their posts and their `users` document in **Firestore**, and confirm by email within 30 days.

## Keep a log
Note the date, what happened, and what you did. It keeps you consistent if someone appeals.

## Look after yourself
Moderating can be heavy. Take breaks, and ask someone you trust to help when you need it.
