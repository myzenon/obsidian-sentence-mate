---
name: update-zestack
description: Updates this project's .zestack/core/ to the latest zestack from GitHub. Use only when the human asks to update or upgrade zestack itself, not the project's own code or dependencies.
---

# Update zestack

1. Clone the latest zestack to a new temp folder outside the project. If SSH fails, tell the human and use HTTPS:

   ```
   git clone git@github.com:myzenon/zestack.git <temp>
   git clone https://github.com/myzenon/zestack.git <temp>
   ```

2. Read `<temp>/playbooks/update.md` and follow it, using `<temp>` as its temp clone. Don't use `.zestack/core/playbooks/update.md`, because the installed copy may be older than the steps the update needs. If both clones fail, stop and tell the human.
