import { Metadata } from 'next';

export async function generateMetadata({ params }: { params: Promise<{ slug: string, locale: string }> }): Promise<Metadata> {
  const { slug, locale } = await params;
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  
  try {
    const res = await fetch(`${API_URL}/blogs/${slug}?locale=${locale}`, { cache: 'no-store' });
    if (res.ok) {
      const blog = await res.json();
      const cleanDescription = blog.content ? blog.content.replace(/<[^>]*>/g, '').substring(0, 150) + '...' : '';
      return {
        title: `${blog.title} | TR TECH Teknik Servis`,
        description: cleanDescription,
        keywords: `${blog.category || 'tamir'}, TRT blog, ${blog.title}`,
        alternates: {
          canonical: `/${locale}/blog/${slug}`,
        },
      };
    }
  } catch (error) {
    console.error("Failed to generate metadata for blog", error);
  }

  return {
    title: 'Blog | TR TECH Teknik Servis',
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
