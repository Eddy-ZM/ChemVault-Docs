import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { unified } from '@astrojs/markdown-remark';
import remarkGfm from 'remark-gfm';
import { markPublicLinks } from './src/public-links.mjs';
import { designUrl } from './src/design-url.mjs';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

// The deployed Pagefind entry script is cached for seven days. Invalidate its
// URL when the document corpus or the locked indexer version changes.
const corpus = new URL('./src/content/docs/', import.meta.url);
const revision = createHash('sha256').update(readFileSync(new URL('./package-lock.json', import.meta.url)));
for (const file of readdirSync(corpus, { recursive: true }).filter(f => /\.mdx?$/.test(f)).sort()) {
  revision.update(file.replaceAll('\\', '/')).update(readFileSync(new URL(file, corpus)));
}

const referenceGroup = (label, directory) => ({
  label, collapsed: true, items: [{ autogenerate: { directory } }],
});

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
        { tag: 'link', attrs: { rel: 'preload', as: 'style', href: designUrl('/cv/shell.css?v=79e6d8feee01') } },
        { tag: 'link', attrs: { rel: 'stylesheet', href: designUrl('/cv/design.css?v=79e6d8feee01') } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/assets/chemvault-apple-touch-icon.png' } },
        { tag: 'meta', attrs: { name: 'application-name', content: 'ChemVault Docs' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#f7f8fa' } },
        { tag: 'script', attrs: { src: designUrl('/cv/suite.js?v=79e6d8feee01'), defer: true } },
      ],
      sidebar: [
        { label: '文档首页', link: '/' },
        {
          label: '开始使用',
          items: [
            { label: '快速开始', slug: 'manual/getting-started' },
            { label: '选择原子、测量与标注', slug: 'manual/knowledge-records' },
            { label: '保存、备份与恢复', slug: 'manual/workspace-backup' },
            { label: '常见问题与排障', slug: 'manual/faq-troubleshooting' },
            { label: '产品地图', slug: 'manual/product-map' },
          ],
        },
        {
          label: '产品与服务',
          collapsed: true,
          items: [
            { label: '使用手册总览', slug: 'manual' },
            { label: '主站与中文站', slug: 'manual/chemvault-website' },
            { label: 'Molecule Studio', slug: 'manual/molecule-studio' },
            { label: 'Files', slug: 'manual/files' },
            { label: 'Lab', slug: 'manual/lab' },
            { label: '跨产品工作流', slug: 'manual/workflows' },
            { label: 'Mail', slug: 'manual/mail' },
            { label: 'Notifications', slug: 'manual/notifications' },
            { label: 'Download Center', slug: 'manual/download-center' },
            { label: 'Apple App', slug: 'manual/apple-apps' },
          ],
        },
        {
          label: '账号与数据',
          collapsed: true,
          items: [
            { label: 'User Center', slug: 'manual/user-center' },
            { label: '角色与权限', slug: 'manual/roles-permissions' },
            { label: '数据生命周期', slug: 'manual/data-lifecycle' },
          ],
        },
        {
          label: '参考与集成',
          collapsed: true,
          items: [
            { label: '术语表', slug: 'manual/glossary' },
            { label: '相关链接', slug: 'manual/links' },
            { label: '公开产品索引', slug: 'manual/suite-content-index' },
            { label: '集成契约', slug: 'manual/integration-contracts' },
          ],
        },
        {
          label: '化学参考',
          collapsed: true,
          items: [
            referenceGroup('反应和机理', 'chemistry'),
            referenceGroup('试剂资料', 'reagents'),
            referenceGroup('实验指南', 'lab-guides'),
            referenceGroup('学习资料', 'downloads'),
            { label: 'CHEM10712 课程索引', slug: 'uom-chemistry/chem10712' },
            referenceGroup('CHEM10712 课程讲义', 'UoM Chemistry/CHEM10712'),
            referenceGroup('CHEM10712 知识点', 'UoM Chemistry/CHEM10712_knowledge_points'),
          ],
        },
        {
          label: '归档与迁移',
          collapsed: true,
          items: [
            { label: 'Extract 迁移说明', slug: 'manual/extract' },
            referenceGroup('历史产品说明', 'projects'),
            referenceGroup('早期学习指南', 'getting-started'),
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
