'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPostById, updatePost } from '@/lib/posts';
import { getImagePreviewUrl, uploadImage } from '@/lib/upload';
import { PostFormData } from '@/types';

const EMPTY_FORM: PostFormData = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImage: '',
  seoTitle: '',
  seoDescription: '',
  category: '',
  tags: [],
  isPublished: false,
  publishedAt: '',
};

function toDateTimeInput(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export default function EditPostPage() {
  const router = useRouter();
  const params = useParams();
  const postId = params.id as string;
  const [formData, setFormData] = useState<PostFormData>(EMPTY_FORM);
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadPost() {
      try {
        const post = await getPostById(postId);
        if (cancelled) return;
        setFormData({
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          content: post.content,
          coverImage: post.coverImage || '',
          seoTitle: post.seoTitle || '',
          seoDescription: post.seoDescription || '',
          category: post.category,
          tags: post.tags || [],
          isPublished: post.isPublished,
          publishedAt: post.publishedAt || '',
        });
      } catch (error) {
        console.error('Error loading post:', error);
        if (!cancelled) {
          setPageError(
            error instanceof Error ? `Không thể tải bài viết: ${error.message}` : 'Không thể tải bài viết.'
          );
        }
      } finally {
        if (!cancelled) setPageLoading(false);
      }
    }

    loadPost();
    return () => {
      cancelled = true;
    };
  }, [postId]);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      setSubmitError('');
      const imageId = await uploadImage(file);
      setFormData((current) => ({ ...current, coverImage: imageId }));
    } catch (error) {
      console.error('Error uploading post cover:', error);
      setSubmitError(
        error instanceof Error ? `Lỗi upload ảnh: ${error.message}` : 'Lỗi upload ảnh. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
      event.target.value = '';
    }
  };

  const handleAddTag = () => {
    const tag = tagInput.trim();
    if (!tag || formData.tags.includes(tag)) return;
    setFormData((current) => ({ ...current, tags: [...current.tags, tag] }));
    setTagInput('');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      setLoading(true);
      setSubmitError('');
      await updatePost(postId, {
        ...formData,
        publishedAt: formData.isPublished
          ? formData.publishedAt || new Date().toISOString()
          : '',
      });
      alert('Cập nhật bài viết thành công!');
      router.push('/admin/posts');
    } catch (error) {
      console.error('Error updating post:', error);
      setSubmitError(
        error instanceof Error ? `Lỗi cập nhật bài viết: ${error.message}` : 'Lỗi cập nhật bài viết. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return <div className="p-8 text-center text-gray-600">Đang tải bài viết...</div>;
  }

  if (pageError) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <p role="alert" className="mb-4 text-red-700">{pageError}</p>
        <button type="button" onClick={() => router.push('/admin/posts')} className="text-blue-600 hover:underline">
          Quay lại danh sách bài viết
        </button>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Chỉnh Sửa Bài Viết</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Tiêu đề *</label>
            <input
              type="text"
              required
              maxLength={150}
              value={formData.title}
              onChange={(event) => setFormData({ ...formData, title: event.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Slug *</label>
            <input
              type="text"
              required
              maxLength={150}
              value={formData.slug}
              onChange={(event) => setFormData({ ...formData, slug: event.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Trích dẫn *</label>
            <textarea
              required
              maxLength={300}
              rows={3}
              value={formData.excerpt}
              onChange={(event) => setFormData({ ...formData, excerpt: event.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Nội dung *</label>
            <textarea
              required
              maxLength={20000}
              rows={16}
              value={formData.content}
              onChange={(event) => setFormData({ ...formData, content: event.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="Nội dung chi tiết (hỗ trợ HTML + YouTube embed)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Ảnh Cover *</label>
            <input type="file" accept="image/*" onChange={handleImageUpload} disabled={loading} className="w-full px-4 py-2 border rounded-lg" />
            {formData.coverImage && (
              <img
                src={getImagePreviewUrl(formData.coverImage)}
                alt="Ảnh cover bài viết"
                className="mt-2 w-48 h-48 object-cover rounded-lg"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Danh mục *</label>
            <select
              required
              value={formData.category}
              onChange={(event) => setFormData({ ...formData, category: event.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            >
              <option value="">Chọn danh mục</option>
              <option value="Tin tức">Tin tức</option>
              <option value="Hướng dẫn">Hướng dẫn</option>
              <option value="Kiến thức">Kiến thức</option>
              <option value="Chăm sóc cây">Chăm sóc cây</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Tags</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={(event) => setTagInput(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), handleAddTag())}
                className="flex-1 px-4 py-2 border rounded-lg"
                placeholder="Nhập tag và nhấn Enter"
              />
              <button type="button" onClick={handleAddTag} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Thêm
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.tags.map((tag) => (
                <span key={tag} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full flex items-center gap-2">
                  {tag}
                  <button
                    type="button"
                    onClick={() => setFormData((current) => ({
                      ...current,
                      tags: current.tags.filter((item) => item !== tag),
                    }))}
                    className="text-blue-600 hover:text-blue-800"
                    aria-label={`Xóa tag ${tag}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">SEO Title</label>
            <input
              type="text"
              maxLength={160}
              value={formData.seoTitle}
              onChange={(event) => setFormData({ ...formData, seoTitle: event.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">SEO Description</label>
            <textarea
              rows={2}
              maxLength={300}
              value={formData.seoDescription}
              onChange={(event) => setFormData({ ...formData, seoDescription: event.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.isPublished}
              onChange={(event) => setFormData({ ...formData, isPublished: event.target.checked })}
              className="w-4 h-4"
            />
            <label className="text-sm font-medium">Xuất bản ngay</label>
          </div>

          {formData.isPublished && (
            <div>
              <label className="block text-sm font-medium mb-2">Ngày xuất bản</label>
              <input
                type="datetime-local"
                value={toDateTimeInput(formData.publishedAt)}
                onChange={(event) => setFormData({
                  ...formData,
                  publishedAt: event.target.value ? new Date(event.target.value).toISOString() : '',
                })}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
          )}

          {submitError && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              {submitError}
            </p>
          )}

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? 'Đang xử lý...' : 'Lưu thay đổi'}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
            >
              Hủy
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
