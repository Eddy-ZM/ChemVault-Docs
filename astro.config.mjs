import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { unified } from '@astrojs/markdown-remark';
import remarkGfm from 'remark-gfm';
import { markPublicLinks } from './src/public-links.mjs';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

// The deployed Pagefind entry script is cached for seven days. Invalidate its
// URL when the document corpus or the locked indexer version changes.
const corpus = new URL('./src/content/docs/', import.meta.url);
const revision = createHash('sha256').update(readFileSync(new URL('./package-lock.json', import.meta.url)));
for (const file of readdirSync(corpus, { recursive: true }).filter(f => /\.mdx?$/.test(f)).sort()) {
  revision.update(file.replaceAll('\\', '/')).update(readFileSync(new URL(file, corpus)));
}

export default defineConfig({
  vite: { define: { __DOCS_INDEX_KEY__: JSON.stringify(revision.digest('hex').slice(0, 16)) } },
  site: 'https://docs.chemvault.science',
  devToolbar: {
    enabled: false,
  },
  markdown: {
    processor: unified({ remarkPlugins: [remarkGfm], rehypePlugins: [markPublicLinks] }),
  },
  integrations: [
    starlight({
      title: 'ChemVault Docs',
      description: 'ChemVault 化学知识库与分子工作站使用手册，介绍结构测量、本地备份和相关服务。',
      locales: { root: { label: '简体中文', lang: 'zh-CN' } },
      favicon: '/cv/mark.svg',
      customCss: ['./src/styles/custom.css'],
      components: {
        Header: './src/components/DocsHeader.astro',
        SkipLink: './src/components/DocsSkipLink.astro',
        ThemeProvider: './src/components/ThemeProvider.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
        Footer: './src/components/DocsFooter.astro',
      },
      lastUpdated: true,
      disable404Route: true,
      head: [
        { tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: '/cv/inter-400-v1.woff2', crossorigin: 'anonymous' } },
        { tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: '/cv/inter-600-v1.woff2', crossorigin: 'anonymous' } },
        { tag: 'link', attrs: { rel: 'preload', as: 'style', href: '/cv/shell.css' } },
        { tag: 'link', attrs: { rel: 'stylesheet', href: '/cv/design.css' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/assets/chemvault-apple-touch-icon.png' } },
        { tag: 'meta', attrs: { name: 'application-name', content: 'ChemVault Docs' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#f7f8fa' } },
        { tag: 'script', attrs: { src: '/cv/suite.js', defer: true } },
      ],
      sidebar: [
        {
          label: '文档首页',
          link: '/',
        },
        {
          label: '使用手册',
          items: [
            {
              label: '总览',
              slug: 'manual',
            },
            {
              label: '产品地图',
              slug: 'manual/product-map',
            },
            {
              label: '公开产品索引',
              slug: 'manual/suite-content-index',
            },
            {
              label: '集成契约',
              slug: 'manual/integration-contracts',
            },
            {
              label: '快速开始',
              slug: 'manual/getting-started',
            },
            {
              label: '主站与中文站',
              slug: 'manual/chemvault-website',
            },
            {
              label: '知识库与分子工作站',
              slug: 'manual/knowledge-records',
            },
            {
              label: 'Lab',
              slug: 'manual/lab',
            },
            {
              label: 'Files',
              slug: 'manual/files',
            },
            {
              label: 'Mail',
              slug: 'manual/mail',
            },
            {
              label: 'User Center',
              slug: 'manual/user-center',
            },
            {
              label: '角色与权限',
              slug: 'manual/roles-permissions',
            },
            {
              label: 'Notifications',
              slug: 'manual/notifications',
            },
            {
              label: '数据生命周期',
              slug: 'manual/data-lifecycle',
            },
            {
              label: 'Molecule Studio',
              slug: 'manual/molecule-studio',
            },
            {
              label: 'Apple App',
              slug: 'manual/apple-apps',
            },
            {
              label: 'Download Center',
              slug: 'manual/download-center',
            },
            {
              label: '跨产品工作流',
              slug: 'manual/workflows',
            },
            {
              label: '术语表',
              slug: 'manual/glossary',
            },
            {
              label: 'FAQ 与排障',
              slug: 'manual/faq-troubleshooting',
            },
            {
              label: '相关链接',
              slug: 'manual/links',
            },
          ],
        },
        {
          label: '产品说明归档',
          items: [
            {
              label: 'Product Overview',
              slug: 'projects/commercial-overview',
            },
            {
              label: 'SaaS Operating Model',
              slug: 'projects/saas-operating-model',
            },
            {
              label: 'Feature Matrix',
              slug: 'projects/feature-matrix',
            },
            {
              label: 'Roadmap',
              slug: 'projects/roadmap',
            },
            {
              label: 'Changelog',
              slug: 'projects/changelog',
            },
          ],
        },
        {
          label: '化学参考',
          items: [
            {
              label: 'Chemistry Notes',
              slug: 'chemistry',
            },
            {
              label: 'Reagent Passports',
              slug: 'reagents',
            },
            {
              label: 'Lab Guides',
              slug: 'lab-guides',
            },
            {
              label: 'Downloads',
              slug: 'downloads',
            },
            {
              label: 'CHEM10712',
              slug: 'uom-chemistry/chem10712',
            },
          ],
        },
        {
          label: '返回 ChemVault',
          link: 'https://chemvault.science',
          attrs: {
            'data-cv-link': 'main',
            target: '_blank',
            rel: 'noreferrer',
          },
        },
        {
          label: '打开 Lab',
          link: 'https://lab.chemvault.science',
          attrs: {
            'data-cv-link': 'lab',
            target: '_blank',
            rel: 'noreferrer',
          },
        },
        {
          label: 'User Center',
          link: 'https://user.chemvault.science',
          attrs: {
            'data-cv-link': 'user',
            target: '_blank',
            rel: 'noreferrer',
          },
        },
        {
          label: 'Download Center',
          link: 'https://download.chemvault.science',
          attrs: {
            'data-cv-link': 'download',
            target: '_blank',
            rel: 'noreferrer',
          },
        },
      ],
    }),
  ],
});
