// The game versions of a project as short ranges, the way Modrinth shows
// them in a project's "Compatibility" ("1.21.x", "1.20.1–1.20.4", "1.19.2").
// A port of getVersionGroupsForDisplay in Modrinth's packages/utils/projects.ts
// (GPL-3.0, like Havi Hub).
//
// versions: the project's game versions, in any order
// all: every game version, newest first, as platforms.gameVersions gives them
//   ({ version, type: 'release' | 'snapshot' | 'alpha' | 'beta' })
// → [{ label, versions }], newest first

const MC_VERSION = /^([0-9]+\.[0-9]+)(\.[0-9]+)?$/;

const minorLabel = (major, minor) => (minor === 0 ? major : `${major}.${minor}`);

// release versions by "major" (1.20, 26.1…); with consecutive, a gap starts a new group
function groupVersions(versions, consecutive) {
  const ranges = [];
  for (const version of versions.slice().reverse()) {
    const m = MC_VERSION.exec(version);
    if (!m) continue;
    const major = m[1];
    const minor = m[2] ? parseInt(m[2].slice(1), 10) : 0;
    const prev = ranges.find((x) => x.major === major && (!consecutive || x.minor[x.minor.length - 1] === minor - 1));
    if (prev) prev.minor.push(minor);
    else ranges.push({ major, minor: [minor] });
  }
  return ranges.reverse();
}

const LEGACY_NAMES = {
  'rd-132211–b1.8.1': 'All legacy versions',
  'a1.0.4–b1.8.1': 'All alpha and beta versions',
  'a1.0.4–a1.2.6': 'All alpha versions',
  'b1.0–b1.8.1': 'All beta versions',
};

// versions that come one after another in the full list, as "first–last"
function groupConsecutive(versions, reference) {
  if (!versions.length) return [];
  const index = new Map(reference.map((v, i) => [v.version, i]));
  const sorted = versions.slice().sort((a, b) => index.get(a) - index.get(b));
  const out = [];
  let start = 0;
  for (let i = 1; i <= sorted.length; i++) {
    if (i === sorted.length || index.get(sorted[i]) !== index.get(sorted[i - 1]) + 1) {
      const members = sorted.slice(start, i);
      const label = members.length === 1 ? members[0] : `${members[members.length - 1]}–${members[0]}`;
      out.push({ label: LEGACY_NAMES[label] || label, versions: members });
      start = i;
    }
  }
  return out;
}

function versionGroups(versions, all) {
  const list = (versions || []).slice();
  if (!list.length) return [];
  const tags = new Map((all || []).map((v) => [v.version, v]));
  // without the full list (offline): each version on its own, newest first
  if (!tags.size) return [...new Set(list)].map((v) => ({ label: v, versions: [v] }));
  const order = new Map(all.map((v, i) => [v.version, i]));
  const known = list.filter((v) => tags.has(v)).sort((a, b) => order.get(a) - order.get(b));
  const typeOf = (v) => tags.get(v).type;

  const releases = known.filter((v) => typeOf(v) === 'release');
  const allReleases = all.filter((v) => v.type === 'release').map((v) => v.version);
  const latestReleaseDate = releases.length ? Date.parse(tags.get(releases[0]).date || '') || 0 : 0;
  const latestSnapshot = known.find((v) => typeOf(v) === 'snapshot' && (!latestReleaseDate || latestReleaseDate < (Date.parse(tags.get(v).date || '') || 0)));

  const fullRanges = groupVersions(allReleases, false);
  const releaseRanges = groupVersions(releases, true).map(({ major, minor }) => {
    const vs = minor.map((n) => minorLabel(major, n));
    if (minor.length === 1) return { label: vs[0], versions: vs };
    const whole = fullRanges.find((x) => x.major === major);
    if (whole && whole.minor.length === minor.length && whole.minor.every((n, i) => n === minor[i])) return { label: `${major}.x`, versions: vs };
    return { label: `${minorLabel(major, minor[0])}–${minorLabel(major, minor[minor.length - 1])}`, versions: vs };
  });

  const legacy = groupConsecutive(
    known.filter((v) => typeOf(v) !== 'snapshot' && typeOf(v) !== 'release'),
    all.filter((v) => v.type !== 'snapshot' && v.type !== 'release'),
  );

  let out;
  if (!releaseRanges.length) {
    // only snapshots: all of them, grouped when there are many
    const snaps = known.filter((v) => typeOf(v) === 'snapshot');
    const snapRanges = snaps.length > 3 ? groupConsecutive(snaps, all.filter((v) => v.type === 'snapshot')) : snaps.map((v) => ({ label: v, versions: [v] }));
    out = [...snapRanges, ...legacy];
  } else {
    out = [...releaseRanges, ...legacy];
  }
  if (releaseRanges.length && latestSnapshot) out = [{ label: latestSnapshot, versions: [latestSnapshot] }, ...out];
  // versions the full list doesn't know (a newer one not in it yet) go first, as they are
  const unknown = list.filter((v) => !tags.has(v));
  return [...unknown.map((v) => ({ label: v, versions: [v] })), ...out];
}

module.exports = { versionGroups };
