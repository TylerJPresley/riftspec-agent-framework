// SPDX-License-Identifier: MIT
// version-check.mjs: skills/riftspec-lifecycle/references/vision.md holds the single source of the framework version
// (`Version: X.Y.Z`), embedded Riftspec Blueprints (`Embedded Riftspec Blueprints: A.B.C`), and embedded Riftspec Webkit (`Embedded Riftspec Webkit: W.X.Y`).
// versionProblems(root) returns problem strings; empty means every copy agrees across:
//   - skills/riftspec-lifecycle/references/vision.md (`Version:`, `Embedded Riftspec Blueprints:`, `Embedded Riftspec Webkit:`)
//   - CHANGELOG.md (top released `## X.Y.Z` heading)
//   - package.json (`version`, `embedded["riftspec-blueprints"]`, `embedded["riftspec-webkit"]`)
//   - README.md (`Version: \`X.Y.Z\``, embedded notes for `riftspec-blueprints` and `riftspec-webkit`)
//   - skills/riftspec-blueprints/SKILL.md (`metadata.version`)
//   - skills/riftspec-blueprints/references/riftspec-blueprints-guide.md (`Version:`)
//   - skills/riftspec-webkit/SKILL.md (`metadata.version`)
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export function versionProblems(root) {
  const vision = join(root, 'skills', 'riftspec-lifecycle', 'references', 'vision.md');
  const changelog = join(root, 'CHANGELOG.md');
  if (!existsSync(vision)) return ['skills/riftspec-lifecycle/references/vision.md is missing'];
  if (!existsSync(changelog)) return ['CHANGELOG.md is missing'];

  const visionText = readFileSync(vision, 'utf8');
  const vm = visionText.match(/^Version:\s*(\S+)\s*$/m);
  if (!vm) return ["no 'Version:' line in skills/riftspec-lifecycle/references/vision.md"];
  const em = visionText.match(/^Embedded Riftspec Blueprints:\s*(\S+)\s*$/m);
  if (!em) return ["no 'Embedded Riftspec Blueprints:' line in skills/riftspec-lifecycle/references/vision.md"];
  const wm = visionText.match(/^Embedded Riftspec Webkit:\s*(\S+)\s*$/m);
  if (!wm) return ["no 'Embedded Riftspec Webkit:' line in skills/riftspec-lifecycle/references/vision.md"];

  const version = vm[1];
  const bpVersion = em[1];
  const wkVersion = wm[1];
  const problems = [];

  let topReleased = null;
  for (const line of readFileSync(changelog, 'utf8').split('\n')) {
    const hm = line.match(/^##\s+(.+?)\s*$/);
    if (hm && hm[1] !== 'Unreleased') {
      topReleased = hm[1];
      break;
    }
  }
  if (topReleased === null) problems.push('CHANGELOG.md has no released heading');
  else if (topReleased !== version) {
    problems.push(`vision Version ${version} does not equal top released CHANGELOG heading ${topReleased}`);
  }

  const pkgPath = join(root, 'package.json');
  if (!existsSync(pkgPath)) {
    problems.push('package.json is missing');
  } else {
    let pkg;
    try {
      pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    } catch {
      pkg = {};
    }
    if (pkg.version !== version) {
      problems.push(`package.json version ${pkg.version} does not equal vision Version ${version}`);
    }
    const pkgBp = pkg?.embedded?.['riftspec-blueprints'];
    if (pkgBp !== bpVersion) {
      problems.push(`package.json embedded["riftspec-blueprints"] ${pkgBp} does not equal vision Embedded Riftspec Blueprints ${bpVersion}`);
    }
    const pkgWk = pkg?.embedded?.['riftspec-webkit'];
    if (pkgWk !== wkVersion) {
      problems.push(`package.json embedded["riftspec-webkit"] ${pkgWk} does not equal vision Embedded Riftspec Webkit ${wkVersion}`);
    }
  }

  const readmePath = join(root, 'README.md');
  if (!existsSync(readmePath)) {
    problems.push('README.md is missing');
  } else {
    const readmeText = readFileSync(readmePath, 'utf8');
    const rvm = readmeText.match(/^Version:\s*`([^`]+)`/m);
    if (!rvm) {
      problems.push('README.md is missing the Version header line');
    } else if (rvm[1] !== version) {
      problems.push(`README.md Version ${rvm[1]} does not equal vision Version ${version}`);
    }
    const rbm = readmeText.match(/Embedded `riftspec-blueprints` Skill \(`v([^`]+)`\)/);
    if (!rbm) {
      problems.push('README.md is missing the Embedded riftspec-blueprints Skill version note');
    } else if (rbm[1] !== bpVersion) {
      problems.push(`README.md Embedded riftspec-blueprints ${rbm[1]} does not equal vision Embedded Riftspec Blueprints ${bpVersion}`);
    }
    const rwm = readmeText.match(/Embedded `riftspec-webkit` Skill \(`v([^`]+)`\)/);
    if (!rwm) {
      problems.push('README.md is missing the Embedded riftspec-webkit Skill version note');
    } else if (rwm[1] !== wkVersion) {
      problems.push(`README.md Embedded riftspec-webkit ${rwm[1]} does not equal vision Embedded Riftspec Webkit ${wkVersion}`);
    }
  }

  const bpSkillPath = join(root, 'skills', 'riftspec-blueprints', 'SKILL.md');
  if (!existsSync(bpSkillPath)) {
    problems.push('skills/riftspec-blueprints/SKILL.md is missing');
  } else {
    const sm = readFileSync(bpSkillPath, 'utf8').match(/^\s+version:\s*"?([^"\s]+)"?\s*$/m);
    if (!sm || sm[1] !== bpVersion) {
      problems.push(`skills/riftspec-blueprints/SKILL.md version ${sm ? sm[1] : 'missing'} does not equal vision Embedded Riftspec Blueprints ${bpVersion}`);
    }
  }

  const bpGuidePath = join(root, 'skills', 'riftspec-blueprints', 'references', 'riftspec-blueprints-guide.md');
  if (!existsSync(bpGuidePath)) {
    problems.push('skills/riftspec-blueprints/references/riftspec-blueprints-guide.md is missing');
  } else {
    const gm = readFileSync(bpGuidePath, 'utf8').match(/^Version:\s*(\S+)\s*$/m);
    if (!gm || gm[1] !== bpVersion) {
      problems.push(`skills/riftspec-blueprints/references/riftspec-blueprints-guide.md Version ${gm ? gm[1] : 'missing'} does not equal vision Embedded Riftspec Blueprints ${bpVersion}`);
    }
  }

  const wkSkillPath = join(root, 'skills', 'riftspec-webkit', 'SKILL.md');
  if (!existsSync(wkSkillPath)) {
    problems.push('skills/riftspec-webkit/SKILL.md is missing');
  } else {
    const wsm = readFileSync(wkSkillPath, 'utf8').match(/^\s+version:\s*"?([^"\s]+)"?\s*$/m);
    if (!wsm || wsm[1] !== wkVersion) {
      problems.push(`skills/riftspec-webkit/SKILL.md version ${wsm ? wsm[1] : 'missing'} does not equal vision Embedded Riftspec Webkit ${wkVersion}`);
    }
  }

  return problems;
}
