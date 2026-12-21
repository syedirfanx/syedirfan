import type { SiteContent } from '../types/site.ts';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  profile: {
    name: 'Arjun Mehta',
    monogram: 'AM',
    role: 'Systems & Product Engineer',
    location: 'Bengaluru & Singapore',
    availability: 'Open to select advisory & engineering collaborations for Q2 2027',
    heroHeadline: 'Building quiet systems built to endure.',
    heroSubheadline:
      'Software engineer crafting distributed infrastructure, local-first tools, and tactile interfaces where performance feels effortless.',
    heroImage: '/src/assets/images/hero_engineer_portrait_1797823854635.jpg',
    heroImageAlt: 'Monochrome studio portrait of Arjun Mehta in architectural lighting',
    heroCaption: 'Studio portrait · Bengaluru, 2026',
    bioIntro:
      'I spend most of my time at the seam between reliable backend systems and calm, responsive user software.',
    bioParagraphs: [
      'Over the past eight years I have built high-throughput observability pipelines, collaborative browser engines, and developer tooling used daily by engineering teams across Asia and Europe. My bias is always toward fewer moving parts, explicit failure modes, and clear documentation.',
      'Good software feels similar to good concrete architecture: unhurried, structurally honest, and free of ornamental noise. Whether profiling tail latency in Rust or adjusting the pacing of a page transition, I treat engineering and craft as a single discipline.',
      'Outside of production systems, I photograph quiet coastal and brutalist spaces on monochrome film, maintain a handful of focused open-source libraries, and occasionally host technical reading groups on databases and distributed consensus.'
    ],
    philosophyQuote:
      'Complexity compounds quietly; clarity requires deliberate subtraction at every layer of the stack.',
    capabilities: [
      {
        id: 'cap-1',
        title: 'Distributed Systems',
        items: 'Go · Rust · PostgreSQL · Kafka · ClickHouse · Telemetry Ingestion'
      },
      {
        id: 'cap-2',
        title: 'Product Engineering',
        items: 'TypeScript · React · Node.js · Local-First Sync · CRDTs · WebGL'
      },
      {
        id: 'cap-3',
        title: 'Infrastructure & Reliability',
        items: 'Linux · Kubernetes · OpenTelemetry · Incident Response · Cost Tuning'
      },
      {
        id: 'cap-4',
        title: 'Design Systems & Writing',
        items: 'Editorial Typography · Accessibility · Technical RFCs · API Design'
      }
    ],
    education: [
      {
        id: 'edu-1',
        period: '2014 – 2018',
        degree: 'B.Tech in Computer Science & Engineering',
        institution: 'National Institute of Technology Karnataka',
        location: 'Surathkal',
        note: 'Research focus on fault-tolerant sensor networks and compilers.'
      },
      {
        id: 'edu-2',
        period: '2022',
        degree: 'Visiting Seminar — Distributed Storage Internals',
        institution: 'National University of Singapore',
        location: 'Singapore',
        note: 'Independent study on LSM-trees and deterministic simulation testing.'
      }
    ],
    recognition: [
      'Speaker at RustIndia 2025 — Zero-Allocation Log Parsing in Production',
      'Featured in Hacker News front page twice for local-first architecture notes',
      'Mentor for 30+ early-career engineers through Open Source Guild Bengaluru'
    ],
    projectCategories: ['Systems', 'Product', 'Open Source'],
    blogCategories: ['Engineering', 'Systems', 'Notes']
  },
  experience: [
    {
      id: 'exp-1',
      period: '2023 – Present',
      role: 'Staff Software Engineer',
      organization: 'Meridian Cloud Systems',
      location: 'Singapore',
      discipline: 'Distributed Infrastructure',
      summary:
        'Leading the telemetry ingestion and query execution group supporting real-time tracing across 4,200 enterprise clusters.',
      highlights: [
        'Re-architected the streaming log ingestion pipeline in Rust, cutting p99 ingestion latency from 840ms to 118ms while lowering compute spend by 41%.',
        'Designed a columnar cold-storage index on object storage enabling sub-second 90-day trace lookups.',
        'Established quarterly architecture review rituals and mentored six senior engineers across Singapore and Bengaluru.'
      ]
    },
    {
      id: 'exp-2',
      period: '2020 – 2023',
      role: 'Senior Product Engineer',
      organization: 'Kestrel Workspace',
      location: 'Bengaluru',
      discipline: 'Local-First Software',
      summary:
        'Core engineer responsible for the offline-first document engine, conflict-free replication protocol, and collaborative web client.',
      highlights: [
        'Shipped a deterministic CRDT sync layer handling 60fps collaborative editing over unreliable mobile networks.',
        'Reduced initial web bundle footprint by 58% through progressive route splitting and custom virtualized list rendering.',
        'Authored the public engineering handbook covering data migration safety and zero-downtime schema changes.'
      ]
    },
    {
      id: 'exp-3',
      period: '2018 – 2020',
      role: 'Software Engineer',
      organization: 'Cairn Financial Labs',
      location: 'Bengaluru',
      discipline: 'Backend & APIs',
      summary:
        'Built idempotent settlement services, audit ledgers, and internal reconciliation tooling for cross-border payments.',
      highlights: [
        'Implemented double-entry PostgreSQL ledger services processing over $1.2B in cumulative annual volume with zero data discrepancies.',
        'Automated end-to-end chaos drills simulating regional database failover and webhook retry storms.'
      ]
    }
  ],
  projects: [
    {
      id: 'proj-1',
      slug: 'strata-telemetry',
      index: '01',
      title: 'Strata Telemetry Engine',
      subtitle: 'High-cardinality trace ingestion written in Rust',
      year: '2025',
      category: 'Systems',
      role: 'Lead Architect',
      location: 'Singapore',
      stack: 'Rust · Arrow · ClickHouse · gRPC',
      image: '/src/assets/images/work_telemetry_architecture_1797823855934.jpg',
      imageAlt: 'Monochrome brutalist glass and steel geometric architecture representing Strata Telemetry',
      summary:
        'A memory-bounded distributed ingestion daemon designed to absorb spiky OpenTelemetry traffic without cascading backpressure.',
      problem:
        'Customer deploy surges routinely triggered 10x traffic spikes that exhausted heap memory in legacy JVM collectors, dropping critical incident spans precisely when engineers needed visibility most.',
      approach:
        'Replaced dynamic heap allocation on the hot path with pre-sized Arrow record batch arenas and bounded lock-free ring buffers backed by local disk spill queues.',
      architecture:
        'Stateless gRPC edge collectors partition traces by tenant affinity before flushing compressed Parquet segments to object storage. Metadata indices stay compact inside PostgreSQL with deterministic partition pruning.',
      outcome:
        'Sustained 1.4 million spans per second on commodity 8-core nodes with zero out-of-memory restarts over fourteen consecutive months in production.',
      metrics: [
        { label: 'Peak Throughput', value: '1.4M spans/s' },
        { label: 'p99 Latency', value: '118 ms' },
        { label: 'Compute Reduction', value: '41%' }
      ],
      liveUrl: 'https://example.com/strata',
      repoUrl: 'https://github.com/example/strata'
    },
    {
      id: 'proj-2',
      slug: 'folio-canvas',
      index: '02',
      title: 'Folio Local-First Canvas',
      subtitle: 'Spatial notebook with instant offline sync',
      year: '2024',
      category: 'Product',
      role: 'Creator & Engineer',
      location: 'Bengaluru',
      stack: 'TypeScript · React · SQLite WASM · CRDT',
      image: '/src/assets/images/work_canvas_desk_1797823856151.jpg',
      imageAlt: 'Overhead studio still life of dark notebook, brass drafting compass, and fountain pen on slate',
      summary:
        'A calm architectural thinking canvas combining markdown manuscripts, geometric sketches, and encrypted peer-to-peer synchronization.',
      problem:
        'Most web note-taking suites tie every keystroke to remote cloud round-trips, introducing subtle lag, brittle offline states, and lock-in to proprietary document trees.',
      approach:
        'Built the entire read and write path against an embedded SQLite WASM store in the browser with background delta synchronization over end-to-end encrypted WebSockets.',
      architecture:
        'Each document mutation compiles to a compact binary operation log applied locally before optimistic UI commit. Conflict resolution uses hybrid logical clocks ensuring convergence across devices.',
      outcome:
        'Adopted by 18,000+ researchers, writers, and independent engineers seeking fast, distraction-free personal archives they control outright.',
      metrics: [
        { label: 'Keystroke to Commit', value: '< 4 ms' },
        { label: 'Active Users', value: '18,400+' },
        { label: 'Offline Reliability', value: '100%' }
      ],
      liveUrl: 'https://example.com/folio',
      repoUrl: 'https://github.com/example/folio'
    },
    {
      id: 'proj-3',
      slug: 'tactile-dsp',
      index: '03',
      title: 'Monolith DSP Workbench',
      subtitle: 'Deterministic audio synthesis & filter toolkit',
      year: '2023',
      category: 'Open Source',
      role: 'Author & Maintainer',
      location: 'Remote',
      stack: 'C++20 · Rust · AudioWorklet · WebAssembly',
      image: '/src/assets/images/work_dsp_hardware_1797823856308.jpg',
      imageAlt: 'Macro monochrome photograph of machined matte black aluminum rotary encoder dials',
      summary:
        'An open-source library of zero-allocation state-variable filters, saturation models, and sample-accurate browser audio graphs.',
      problem:
        'Prototyping physical-modeling audio instruments on the web often suffered from jitter, clicks on parameter sweeps, and wide divergence between desktop VST and browser behavior.',
      approach:
        'Authored a single portable DSP core compiled identically to native desktop plugins and sandboxed WebAssembly AudioWorklet processors with SIMD acceleration.',
      architecture:
        'Parameter automation interpolates per sample inside lock-free atomic slots, separating real-time audio callbacks cleanly from UI rendering frames.',
      outcome:
        'Over 2,900 GitHub stars and embedded across independent synthesizer experiments, university sound-design coursework, and live performance rigs.',
      metrics: [
        { label: 'GitHub Stars', value: '2,940' },
        { label: 'Audio Jitter', value: '< 0.2 ms' },
        { label: 'Core Footprint', value: '38 KB' }
      ],
      liveUrl: 'https://example.com/monolith-dsp',
      repoUrl: 'https://github.com/example/monolith-dsp'
    }
  ],
  posts: [
    {
      id: 'post-1',
      slug: 'quiet-software-and-subtraction',
      title: 'Notes on Quiet Software and Deliberate Subtraction',
      excerpt:
        'Why the most resilient systems I have maintained share one unusual habit: removing features, layers, and flags before adding new ones.',
      date: '2026-11-12',
      readTime: '6 min read',
      category: 'Engineering',
      status: 'published',
      blocks: [
        {
          id: 'b1',
          type: 'paragraph',
          content:
            'Most engineering organizations reward visible addition. Launching a new service, introducing a fresh abstraction layer, or adding configuration knobs reads as progress during quarterly reviews. Yet nearly every painful outage I have debugged began with an accumulation of small, sensible additions that no single person could hold in their head at once.'
        },
        {
          id: 'b2',
          type: 'heading',
          content: 'The Hidden Rent of Every Layer'
        },
        {
          id: 'b3',
          type: 'paragraph',
          content:
            'Every indirection charges ongoing rent: extra serialization latency, another dashboard to maintain, another onboarding diagram that quietly goes stale. Before introducing a queue or cache, ask whether a single well-indexed PostgreSQL query paired with clear timeouts already solves the problem with ten percent of the operational risk.'
        },
        {
          id: 'b4',
          type: 'quote',
          content:
            'Reliability rarely arrives when you invent a cleverer failover mechanism. It arrives when fewer things are capable of breaking together.'
        },
        {
          id: 'b5',
          type: 'heading',
          content: 'A Practical Pre-Ship Checklist'
        },
        {
          id: 'b6',
          type: 'paragraph',
          content:
            'When reviewing a design document, I now reserve the final fifteen minutes exclusively for deletion. Which retry loops mask upstream bugs? Which feature flags finished rolling out six months ago? Removing one unnecessary boundary makes every future debugging session noticeably calmer.'
        }
      ]
    },
    {
      id: 'post-2',
      slug: 'bounded-queues-in-rust',
      title: 'Designing Memory-Bounded Pipelines Under Backpressure',
      excerpt:
        'A field guide to preventing tail-latency collapse in high-cardinality ingestion servers using fixed arenas and explicit shedding policies.',
      date: '2026-08-29',
      readTime: '8 min read',
      category: 'Systems',
      status: 'published',
      blocks: [
        {
          id: 'b1',
          type: 'paragraph',
          content:
            'Unbounded channels look inviting during prototyping because they never ask the hard question: what happens when producers briefly outpace downstream storage? Under production traffic spikes, unbounded buffers trade transient slowness for catastrophic process termination.'
        },
        {
          id: 'b2',
          type: 'heading',
          content: 'Make Saturation Observable Early'
        },
        {
          id: 'b3',
          type: 'paragraph',
          content:
            'Replacing unbounded queues with explicit capacity limits forces callers to acknowledge backpressure immediately. When a channel hits capacity, you gain the ability to choose deliberately between spilling to disk, coalescing older samples, or returning a retryable status code.'
        },
        {
          id: 'b4',
          type: 'code',
          language: 'rust',
          content:
            'let (tx, mut rx) = tokio::sync::mpsc::channel::<Batch>(MAX_INFLIGHT);\nif let Err(err) = tx.try_send(batch) {\n    metrics.shed_total.fetch_add(1, Ordering::Relaxed);\n    spill_queue.append(err.into_inner()).await?;\n}'
        },
        {
          id: 'b5',
          type: 'paragraph',
          content:
            'Once we enforced hard memory ceilings across every ingestion shard, tail latency stopped exhibiting cliff-like behavior during peak deploy windows. Operators could finally inspect clear saturation metrics minutes before any user noticed degradation.'
        }
      ]
    },
    {
      id: 'post-3',
      slug: 'photographing-concrete-in-low-light',
      title: 'Photographing Concrete Structures After Sunset',
      excerpt:
        'Observations from shooting architectural stillness on monochrome film and how patience changes the way we notice light and structure.',
      date: '2026-06-14',
      readTime: '4 min read',
      category: 'Notes',
      status: 'published',
      blocks: [
        {
          id: 'b1',
          type: 'paragraph',
          content:
            'Direct midday sun flattens concrete into harsh white glare. Wait twenty minutes past sunset, however, and raw architectural walls begin absorbing the quiet gradient of the sky—revealing subtle formwork seams, rain streaks, and the calm warmth of a single distant window.'
        },
        {
          id: 'b2',
          type: 'quote',
          content:
            'Constraints like a fixed 35mm lens and thirty-six exposures slow your eye down enough to recognize composition before raising the viewfinder.'
        },
        {
          id: 'b3',
          type: 'paragraph',
          content:
            'I find this habit carries directly back to software work. Stepping away from bright dashboards and fast loops makes structural flaws—and opportunities for restraint—immediately visible.'
        }
      ]
    },
    {
      id: 'post-4',
      slug: 'draft-crdt-compaction-notes',
      title: 'Working Notes on CRDT Snapshot Compaction',
      excerpt:
        'Private draft exploring incremental Merkle checkpoints for browser-hosted SQLite stores.',
      date: '2026-12-01',
      readTime: '5 min read',
      category: 'Systems',
      status: 'draft',
      blocks: [
        {
          id: 'b1',
          type: 'paragraph',
          content:
            'This draft is only visible inside the protected admin editor until switched to published.'
        }
      ]
    }
  ],
  gallery: [
    {
      id: 'gal-1',
      title: 'Still Water Courtyard',
      album: 'Coastal & Twilight',
      albumDescription: 'Quiet waterlines, concrete edges, and low ambient light captured after sunset.',
      location: 'Kochi Coast',
      year: '2026',
      medium: '',
      camera: '',
      caption: 'Concrete walkway descending to still twilight water opposite a single tungsten cabin window.',
      image: '/src/assets/images/archive_courtyard_twilight_1797823855471.jpg',
      imageAlt: 'Quiet concrete courtyard overlooking calm water at twilight with one warm lit window',
      aspect: 'landscape'
    },
    {
      id: 'gal-2',
      title: 'Helix Daylight Study',
      album: 'Architectural Studies',
      albumDescription: 'Geometry, repetition, and natural shadow falling across raw concrete and steel surfaces.',
      location: 'Singapore',
      year: '2026',
      medium: '',
      camera: '',
      caption: 'Late afternoon sun sweeping across cast-in-place stairwell geometry.',
      image: '/src/assets/images/archive_concrete_staircase_1797823857535.jpg',
      imageAlt: 'Sculptural monochrome concrete spiral staircase illuminated by natural daylight from above',
      aspect: 'portrait'
    },
    {
      id: 'gal-3',
      title: 'Vertical Facade Rhythm',
      album: 'Architectural Studies',
      albumDescription: 'Geometry, repetition, and natural shadow falling across raw concrete and steel surfaces.',
      location: 'Tokyo',
      year: '2025',
      medium: '',
      camera: '',
      caption: 'Repeating anodized fins catching the last silver horizon light before nightfall.',
      image: '/src/assets/images/work_telemetry_architecture_1797823855934.jpg',
      imageAlt: 'Repeating dark vertical glass and steel facade ribs catching soft rim light',
      aspect: 'landscape'
    },
    {
      id: 'gal-4',
      title: 'Workbench Instruments',
      album: 'Studio Objects',
      albumDescription: 'Everyday tools, notebooks, and small tactile details from the desk.',
      location: 'Bengaluru Studio',
      year: '2025',
      medium: '',
      camera: '',
      caption: 'Morning drafting notes beside a brass compass before sketching state-machine transitions.',
      image: '/src/assets/images/work_canvas_desk_1797823856151.jpg',
      imageAlt: 'Dark slate workbench with open dot-grid notebook, brass drafting compass, and fountain pen',
      aspect: 'landscape'
    }
  ],
  extracurriculars: [
    {
      id: 'ext-1',
      category: 'Community',
      title: 'Systems Paper Reading Circle',
      period: '2022 – Present',
      organization: 'Bengaluru & Singapore',
      description:
        'Organize bi-weekly small-group discussions dissecting foundational papers from Dynamo, Raft, and Spanner to modern LSM storage engines.',
      linkLabel: 'Reading Archive',
      linkUrl: 'https://github.com/example/reading-circle'
    },
    {
      id: 'ext-2',
      category: 'Speaking',
      title: 'Zero-Allocation Log Parsing in Production',
      period: '2025',
      organization: 'RustIndia Annual Conference',
      description:
        'Keynote walkthrough covering arena allocation, SIMD byte scanning, and flamegraph profiling for high-volume log collectors.',
      linkLabel: 'Talk Slides',
      linkUrl: 'https://example.com/rustindia-2025'
    },
    {
      id: 'ext-3',
      category: 'Mentorship',
      title: 'Open Source Guild Mentor',
      period: '2021 – Present',
      organization: 'Volunteer Initiative',
      description:
        'Guided 30+ university students and career-transitioning developers through code review habits, testing strategy, and upstream contributions.',
      linkLabel: 'Program Notes',
      linkUrl: 'https://example.com/guild'
    },
    {
      id: 'ext-4',
      category: 'Curatorial',
      title: 'Nocturne Monochrome Zine',
      period: '2024',
      organization: 'Independent Print Edition',
      description:
        'Edited and typeset a limited 100-copy risograph booklet documenting quiet transit architecture across Bengaluru, Kochi, and Kyoto.',
      linkLabel: 'Edition Notes',
      linkUrl: 'https://example.com/nocturne-zine'
    }
  ],
  contact: {
    headline: 'Let’s build something worth keeping.',
    lead:
      'Available for select engineering advisory, technical collaborations, speaking invitations, or thoughtful conversations about software craft.',
    email: 'arjun@mehtastudio.dev',
    responseNote: 'I typically respond within two business days.',
    locationNote: 'Bengaluru (IST) · Singapore (SGT)',
    socials: [
      { id: 'soc-1', label: 'GitHub', href: 'https://github.com/example' },
      { id: 'soc-2', label: 'LinkedIn', href: 'https://linkedin.com/in/example' },
      { id: 'soc-3', label: 'X / Twitter', href: 'https://x.com/example' },
      { id: 'soc-4', label: 'Read.cv', href: 'https://read.cv/example' }
    ]
  }
};
