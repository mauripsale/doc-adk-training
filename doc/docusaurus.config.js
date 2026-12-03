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
          ignorePatterns: ['/presenter', '/presenter/**'],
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
        redirects: [
          // Part 3 MAS redesign redirects (19->16, 16->17, 17->19)
          { from: ['/docs/module19-collaborative-teams/', '/module19-collaborative-teams/'], to: '/docs/module16-collaborative-teams/' },
          { from: ['/docs/module19-collaborative-teams/lab', '/module19-collaborative-teams/lab'], to: '/docs/module16-collaborative-teams/lab' },
          { from: ['/docs/module16-static-orchestration/', '/module16-static-orchestration/'], to: '/docs/module17-static-orchestration/' },
          { from: ['/docs/module16-static-orchestration/lab', '/module16-static-orchestration/lab'], to: '/docs/module17-static-orchestration/lab' },
          { from: ['/docs/module17-structured-routing/', '/module17-structured-routing/'], to: '/docs/module19-structured-routing/' },
          { from: ['/docs/module17-structured-routing/lab', '/module17-structured-routing/lab'], to: '/docs/module19-structured-routing/lab' },
          // Part 4 monotonic prerequisite swap (Callbacks 26->25, Observability 25->26)
          { from: ['/docs/module26-callbacks/', '/module26-callbacks/'], to: '/docs/module25-callbacks/' },
          { from: ['/docs/module26-callbacks/lab', '/module26-callbacks/lab'], to: '/docs/module25-callbacks/lab' },
          { from: ['/docs/module25-observability/', '/module25-observability/'], to: '/docs/module26-observability/' },
          { from: ['/docs/module25-observability/lab', '/module25-observability/lab'], to: '/docs/module26-observability/lab' },
        ],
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
