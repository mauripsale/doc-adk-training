const config = {
  title: 'ADK: From Zero to Hero',
  url: 'https://mauripsale.github.io',
  baseUrl: '/doc-adk-training/',
  favicon: 'img/favicon.png',
  headTags: [
    {
      tagName: 'link',
      attributes: {
        rel: 'preconnect',
        href: 'https://fonts.googleapis.com',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossorigin: 'anonymous',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap',
      },
    },
  ],
  onBrokenLinks: 'throw',
  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },
  themeConfig: {
    image: 'img/social-card.jpg',
    navbar: {
      title: 'ADK: From Zero to Hero',
      logo: {
        alt: 'Maurizio Ipsale',
        src: 'img/favicon.png',
        width: 32,
        height: 32,
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'tutorialSidebar',
          position: 'left',
          label: 'Modules',
        },
        {
          type: 'custom-navbarProgress',
          position: 'right',
        },
        {
          type: 'search',
          position: 'right',
        },
        {
          href: 'https://github.com/mauripsale/doc-adk-training',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Course',
          items: [
            {label: 'Start Module 01', to: '/docs/module01-intro-to-ai-agents/'},
            {label: 'All Modules', to: '/docs/module01-intro-to-ai-agents/'},
          ],
        },
        {
          title: 'Instructor',
          items: [
            {label: 'LinkedIn', href: 'https://www.linkedin.com/in/maurizioipsale/'},
            {label: 'GitHub', href: 'https://github.com/mauripsale/doc-adk-training'},
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Maurizio Ipsale. Built with Docusaurus.`,
    },
  },
  presets: [
    [
      '@docusaurus/preset-classic',
      {
        docs: {
          sidebarPath: './sidebars.js',
          path: '../training',
          routeBasePath: '/docs',
          include: ['**/*.md', '**/*.mdx'],
          exclude: [
            '**/_*.{js,jsx,ts,tsx,md,mdx}',
            '**/_*/**',
            '**/lab-solution.md',
            '**/lab-solution/**',
          ],
          async sidebarItemsGenerator({defaultSidebarItemsGenerator, ...args}) {
            const sidebarItems = await defaultSidebarItemsGenerator(args);

            // Recursive function to filter out 'lab-solution' items
            const filterSolutions = (items) => {
              return items.filter((item) => {
                // If it's a category, filter its children recursively
                if (item.type === 'category') {
                  item.items = filterSolutions(item.items);
                  // Keep the category only if it's not empty (optional, but good for clean menus)
                  return item.items.length > 0;
                }
                // If it's a doc, check if its ID is 'lab-solution'
                if (item.type === 'doc') {
                  return !item.id.endsWith('lab-solution');
                }
                return true;
              });
            };

            return filterSolutions(sidebarItems);
          },
        },
        blog: false,
        sitemap: {
          ignorePatterns: ['**/presenter', '**/presenter/**'],
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      },
    ],
  ],
  themes: [
    '@docusaurus/theme-mermaid',
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      /** @type {import("@easyops-cn/docusaurus-search-local").PluginOptions} */
      ({
        hashed: true,
        language: ['en'],
        docsDir: '../training',
        docsRouteBasePath: '/docs',
        indexDocs: true,
        indexBlog: false,
        indexPages: true,
        ignoreFiles: [/presenter/],
        ignoreCssSelectors: ['[data-solution-vault-id]', '[aria-hidden="true"]'],
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
      }),
    ],
  ],
  plugins: [
    [
      '@docusaurus/plugin-client-redirects',
      {
        redirects: (() => {
          const LEGACY_SLUG_REDIRECTS = [
            // Historical Part 3 & Part 4 redirects pointed directly to final 01..50 targets
            ['module19-collaborative-teams', 'module18-collaborative-teams'],
            ['module16-static-orchestration', 'module19-static-orchestration'],
            ['module17-structured-routing', 'module21-structured-routing'],
            ['module26-callbacks', 'module28-callbacks'],
            ['module25-observability', 'module30-observability'],
            // Complete 01..50 contiguous curriculum renumbering redirects (46 renamed slugs)
            ['module04_5-multi-model-litellm', 'module05-multi-model-litellm'],
            ['module05-running-agents', 'module06-running-agents'],
            ['module06-programmatic-execution', 'module07-programmatic-execution'],
            ['module07-multimodal-and-images', 'module08-multimodal-and-images'],
            ['module08-intro-to-tools', 'module09-intro-to-tools'],
            ['module09-intro-custom-function-tools', 'module10-intro-custom-function-tools'],
            ['module10-advanced-function-tools', 'module11-advanced-function-tools'],
            ['module11-openapi-tools', 'module12-openapi-tools'],
            ['module12-built-in-tools-grounding', 'module13-built-in-tools-grounding'],
            ['module13-tool-context', 'module14-tool-context'],
            ['module13_5-firestore-persistence', 'module15-firestore-persistence'],
            ['module14-third-party-tools', 'module16-third-party-tools'],
            ['module15-intro-to-multi-agent-systems', 'module17-intro-to-multi-agent-systems'],
            ['module16-collaborative-teams', 'module18-collaborative-teams'],
            ['module17-static-orchestration', 'module19-static-orchestration'],
            ['module18-dynamic-orchestration', 'module20-dynamic-orchestration'],
            ['module19-structured-routing', 'module21-structured-routing'],
            ['module20-cyclic-workflows', 'module22-cyclic-workflows'],
            ['module21-distributed-graphs', 'module23-distributed-graphs'],
            ['module21_5-mas-knowledge-milestone', 'module24-mas-knowledge-milestone'],
            ['module22-state-and-memory', 'module25-state-and-memory'],
            ['module23-artifacts', 'module26-artifacts'],
            ['module24-evaluation', 'module27-evaluation'],
            ['module25-callbacks', 'module28-callbacks'],
            ['module25_5-rai-safety-plugins', 'module29-rai-safety-plugins'],
            ['module26-observability', 'module30-observability'],
            ['module27-intro-to-mcp', 'module31-intro-to-mcp'],
            ['module28-building-mcp-tools', 'module32-building-mcp-tools'],
            ['module29-ui-integration-intro', 'module33-ui-integration-intro'],
            ['module30-custom-streaming-client', 'module34-custom-streaming-client'],
            ['module30_1-agents-cli-spec-and-scaffolding', 'module35-agents-cli-spec-and-scaffolding'],
            ['module30_2-agents-cli-eval-and-gepa', 'module36-agents-cli-eval-and-gepa'],
            ['module30_3-agents-cli-extensions-and-cicd', 'module37-agents-cli-extensions-and-cicd'],
            ['module30_4-agents-cli-observability-and-cost', 'module38-agents-cli-observability-and-cost'],
            ['module31-production-deployment-strategies', 'module39-production-deployment-strategies'],
            ['module32-deployment-cloud-run', 'module40-deployment-cloud-run'],
            ['module33-deployment-gke', 'module41-deployment-gke'],
            ['module34-deploying-mcp-server-cloud-run', 'module42-deploying-mcp-server-cloud-run'],
            ['module35-deployment-agent-runtime', 'module43-deployment-agent-runtime'],
            ['module36-gemini-enterprise', 'module44-gemini-enterprise'],
            ['module38-best-practices', 'module45-best-practices'],
            ['module39-plugins', 'module46-plugins'],
            ['module39_5-agent-skills', 'module47-agent-skills'],
            ['module39_6-spec-driven-development', 'module48-spec-driven-development'],
            ['module37-advanced-personalized-shopping-agent', 'module49-advanced-personalized-shopping-agent'],
            ['module40-advanced-capstone-aegis-incident-response', 'module50-advanced-capstone-aegis-incident-response'],
          ];
          const DOCS_ONLY_SLUGS = new Set([
            'module30_1-agents-cli-spec-and-scaffolding',
            'module30_2-agents-cli-eval-and-gepa',
            'module30_3-agents-cli-extensions-and-cicd',
            'module30_4-agents-cli-observability-and-cost',
            'module39_6-spec-driven-development',
          ]);
          return LEGACY_SLUG_REDIRECTS.flatMap(([oldSlug, newSlug]) => {
            const docsOnly = DOCS_ONLY_SLUGS.has(oldSlug);
            return [
              {
                from: docsOnly ? [`/docs/${oldSlug}/`] : [`/docs/${oldSlug}/`, `/${oldSlug}/`],
                to: `/docs/${newSlug}/`,
              },
              {
                from: docsOnly ? [`/docs/${oldSlug}/lab`] : [`/docs/${oldSlug}/lab`, `/${oldSlug}/lab`],
                to: `/docs/${newSlug}/lab`,
              },
            ];
          });
        })(),
        // Every doc used to live at the site root (routeBasePath: '/').
        // Now docs live under /docs — redirect every old bare URL to its
        // new /docs-prefixed home so no previously-shared link breaks.
        createRedirects(existingPath) {
          if (existingPath.startsWith('/docs/')) {
            return [existingPath.replace(/^\/docs\//, '/')];
          }
          return undefined;
        },
      },
    ],
  ],
};

export default config;
