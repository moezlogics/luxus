'use client'
import React, { use, useEffect } from 'react'
import Image from 'next/image'
import { Content } from '@tiptap/react'
import { useRouter } from 'next/navigation';
import { CreateBlogSchema, TCreateBlog } from '@/lib/validations';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AddContent } from '@/components/admin/blog/components';
import { useMutation } from '@tanstack/react-query';
import { API } from '@/lib/api';
import { Asset, Blog } from '@prisma/client';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ImageIcon, XCircle, Loader2, FileText, Tag, Key } from 'lucide-react';
import { getImageUrl } from '@/lib/utils';

const initialValues: TCreateBlog = {
    title: '',
    slug: '',
    content: {},
    tags: [],
    cover: '',
    info: '',
    keywords: [],
    draft: true,
    canonical: '',
    seo_title: '',
    seo_description: '',
}

type TParams = {
    slug: string
}

export default function Page({ params: paramsPromise }: { params: Promise<TParams> }) {
    const params = use(paramsPromise)
    const router = useRouter()
    const [blogToEdit, setBlogToEdit] = React.useState<Blog>()
    const [tag, setTag] = React.useState<string>('')
    const [keyword, setKeyword] = React.useState<string>('')
    const [content, setContent] = React.useState<Content>({})

    const { mutate: createBlog, isPending } = useMutation({
        mutationFn: (data: TCreateBlog) => API.queryPut<Blog>({ url: '/api/admin/blog/' + blogToEdit!.id, payload: data, auth: true }),
        onSuccess: (data: Blog) => {
            toast.success('Blog created')
            if (data.draft) {
                // Drafts are not public: opening /blog/<slug> would be a 404.
                toast.info('Saved as draft. Turn off "Draft" to publish it.')
                router.push('/admin/blog')
            } else {
                window.location.href = `/blog/${data.slug}`
            }
        },
        onError: (error: any) => {
            toast.error(error.message)
        }
    })

    const { mutate: uploadAsset } = useMutation({
        mutationFn: (data: FormData) => API.queryPost<Asset>({ url: '/api/admin/assets', payload: data, auth: true, isMultipart: true }),
        onSuccess: (data: Asset) => {
            toast.success('Asset uploaded')
            form.setValue('cover', data.url)
        },
        onError: (error: any) => {
            toast.error(error.message)
        }
    })

    const onUpload = () => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = 'image/*'
        input.multiple = false
        input.onchange = async () => {
            if (!input.files) return
            const file = input.files[0]
            const formData = new FormData()
            formData.append('file', file)
            uploadAsset(formData)
        }
        input.click()
    }

    const form = useForm({
        defaultValues: initialValues,
        resolver: zodResolver(CreateBlogSchema)
    })

    const onSubmit = (data: TCreateBlog) => {
        // Merge editor content into payload
        const payload: TCreateBlog = {
            ...data,
            content: content,
        };
        createBlog(payload);
    }

    useEffect(() => {
        if (params.slug) {
            getBlog()
        }
    }, [])

    const getBlog = async () => {
        const { data, success, message } = await API.get<Blog>({ url: `/api/admin/blog/${params.slug}`, auth: true })
        if (!success) {
            toast.error(message)
        }
        if (success && data) {
            setContent(data.content as Content)
            form.setValue('title', data.title)
            form.setValue('slug', data.slug)
            form.setValue('tags', data.tags)
            form.setValue('cover', data.cover)
            form.setValue('info', data.info)
            form.setValue('keywords', data.keywords)
            form.setValue('draft', data.draft)
            form.setValue('canonical', data.canonical || '')
            form.setValue('seo_title', data.seo_title || '')
            form.setValue('seo_description', data.seo_description || '')
            setBlogToEdit(data)
        }
    }

    const updateContent = (content: Content, contentJson: Object, text: string) => {
        setContent(content);
        form.setValue('content', contentJson)
        let info = text;
        info = info.length > 100 ? info.slice(0, 100) + '...' : info;
        info = info.replace(/\s+/g, ' ').trim();
        form.setValue('info', info)
    }

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        form.setValue('title', e.target.value)
        let title = e.target.value;
        let slug = title.toLowerCase().replace(/ /g, '-');
        form.setValue('slug', slug)
        form.setValue('info', title) //Fix Me 
    }

    const handleTagsChange = () => {
        if (tag !== '') {
            const tags = form.getValues('tags') || []
            if (tags.includes(tag)) {
                toast.error('Tag already exists')
                return;
            }
            if (tags.length > 6) {
                toast.error('Tag length must be less than 6')
                return;
            }
            form.setValue('tags', [...tags, tag])
            setTag('')
        }
    }

    const onRemoveTag = (index: number) => {
        const tags = form.getValues('tags') || []
        form.setValue('tags', tags.filter((tag, i) => i !== index))
    }

    const handleKeywordsChange = () => {
        if (keyword !== '') {
            const keywords = form.getValues('keywords') || []
            if (keywords.includes(keyword)) {
                toast.error('Keyword already exists')
                return;
            }
            form.setValue('keywords', [...keywords, keyword])
            setKeyword('')
        }
    }

    const onRemoveKeyword = (index: number) => {
        const keywords = form.getValues('keywords') || []
        form.setValue('keywords', keywords.filter((keyword, i) => i !== index))
    }

    return (
        <div className='flex flex-col min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 sm:p-8'>
            {/* Header Section */}
            <div className='mb-8'>
                <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6'>
                    <div className='flex flex-col gap-2'>
                        <h1 className='text-4xl font-bold text-slate-900'>Create Blog Post</h1>
                        <p className='text-slate-600'>Create engaging content for your blog</p>
                    </div>
                    <div className='flex items-center gap-3 w-full sm:w-auto'>
                        <Button
                            type='button'
                            variant='outline'
                            disabled={isPending}
                            onClick={() => {
                                form.setValue('draft', true)
                                form.handleSubmit(onSubmit)()
                            }}
                            className='flex-1 sm:flex-none'
                        >
                            {isPending && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
                            Update as Draft
                        </Button>
                        <Button
                            type='submit'
                            disabled={isPending}
                            onClick={() => {
                                form.setValue('draft', false)
                                form.handleSubmit(onSubmit)()
                            }}
                            className='flex-1 sm:flex-none'
                        >
                            {isPending && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
                            Update & Publish
                        </Button>
                    </div>
                </div>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className='flex flex-col lg:flex-row gap-8'>
                    {/* Main Content Column */}
                    <div className='flex-1 space-y-6'>
                        {/* Title and Slug Card */}
                        <Card className='border-slate-200 shadow-md hover:shadow-lg transition-shadow'>
                            <CardHeader className='bg-gradient-to-r from-blue-50 to-indigo-50 border-b'>
                                <CardTitle className='flex items-center gap-2'>
                                    <FileText className='h-5 w-5 text-blue-600' />
                                    Post Details
                                </CardTitle>
                            </CardHeader>
                            <CardContent className='space-y-5 pt-6'>
                                <FormField
                                    control={form.control}
                                    name="title"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className='text-slate-700 font-semibold'>Title</FormLabel>
                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    placeholder="Enter blog post title"
                                                    onChange={handleTitleChange}
                                                    className='border-slate-300 focus:border-blue-500'
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="slug"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className='text-slate-700 font-semibold'>URL Slug</FormLabel>
                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    placeholder="url-slug-auto-generated"
                                                    className='border-slate-300 focus:border-blue-500'
                                                />
                                            </FormControl>
                                            <p className='text-xs text-slate-500 mt-2'>Auto-generated from title</p>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="canonical"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className='text-slate-700 font-semibold'>Canonical URL (Optional)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    placeholder="https://example.com/blog/..."
                                                    className='border-slate-300 focus:border-blue-500'
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="seo_title"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className='text-slate-700 font-semibold'>SEO Title (Optional)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    placeholder="Custom SEO Title"
                                                    className='border-slate-300 focus:border-blue-500'
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="seo_description"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className='text-slate-700 font-semibold'>SEO Description (Optional)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    placeholder="Custom SEO Description"
                                                    className='border-slate-300 focus:border-blue-500'
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </CardContent>
                        </Card>

                        {/* Tags Card */}
                        <Card className='border-slate-200 shadow-md hover:shadow-lg transition-shadow'>
                            <CardHeader className='bg-gradient-to-r from-green-50 to-emerald-50 border-b'>
                                <CardTitle className='flex items-center gap-2'>
                                    <Tag className='h-5 w-5 text-green-600' />
                                    Tags
                                </CardTitle>
                            </CardHeader>
                            <CardContent className='space-y-4 pt-6'>
                                <div className='flex flex-wrap gap-2 min-h-10'>
                                    {(form.watch('tags') || []).map((tag, index) => (
                                        <Badge
                                            key={index}
                                            variant='secondary'
                                            className='px-3 py-1.5 cursor-pointer hover:bg-red-100 transition-colors group'
                                            onClick={() => onRemoveTag(index)}
                                        >
                                            {tag}
                                            <XCircle className='ml-2 h-3 w-3 opacity-60 group-hover:opacity-100' />
                                        </Badge>
                                    ))}
                                </div>
                                <Separator />
                                <div className='flex gap-2'>
                                    <FormField
                                        control={form.control}
                                        name="tags"
                                        render={({ field }) => (
                                            <FormItem className='flex-1'>
                                                <FormControl>
                                                    <Input
                                                        type='text'
                                                        placeholder='Add a tag and press Enter or click Add'
                                                        className='border-slate-300 focus:border-green-500'
                                                        value={tag}
                                                        onChange={(e) => setTag(e.target.value)}
                                                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleTagsChange())}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <Button type='button' size='sm' onClick={handleTagsChange} className='mt-1'>
                                        Add
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Keywords Card */}
                        <Card className='border-slate-200 shadow-md hover:shadow-lg transition-shadow'>
                            <CardHeader className='bg-gradient-to-r from-purple-50 to-violet-50 border-b'>
                                <CardTitle className='flex items-center gap-2'>
                                    <Key className='h-5 w-5 text-purple-600' />
                                    Keywords
                                </CardTitle>
                            </CardHeader>
                            <CardContent className='space-y-4 pt-6'>
                                <div className='flex flex-wrap gap-2 min-h-10'>
                                    {(form.watch('keywords') || []).map((keyword, index) => (
                                        <Badge
                                            key={index}
                                            variant='default'
                                            className='px-3 py-1.5 cursor-pointer hover:opacity-75 transition-opacity group'
                                            onClick={() => onRemoveKeyword(index)}
                                        >
                                            {keyword}
                                            <XCircle className='ml-2 h-3 w-3 opacity-60 group-hover:opacity-100' />
                                        </Badge>
                                    ))}
                                </div>
                                <Separator />
                                <div className='flex gap-2'>
                                    <FormField
                                        control={form.control}
                                        name="keywords"
                                        render={({ field }) => (
                                            <FormItem className='flex-1'>
                                                <FormControl>
                                                    <Input
                                                        type='text'
                                                        placeholder='Add a keyword and press Enter or click Add'
                                                        className='border-slate-300 focus:border-purple-500'
                                                        value={keyword}
                                                        onChange={(e) => setKeyword(e.target.value)}
                                                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleKeywordsChange())}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <Button type='button' size='sm' onClick={handleKeywordsChange} className='mt-1'>
                                        Add
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sidebar - Cover Image */}
                    <div className='w-full lg:w-80 space-y-6'>
                        <Card className='border-slate-200 shadow-md hover:shadow-lg transition-shadow sticky top-8'>
                            <CardHeader className='bg-gradient-to-r from-orange-50 to-red-50 border-b'>
                                <CardTitle className='flex items-center gap-2'>
                                    <ImageIcon className='h-5 w-5 text-orange-600' />
                                    Cover Image
                                </CardTitle>
                            </CardHeader>
                            <CardContent className='pt-6'>
                                <FormField
                                    control={form.control}
                                    name="cover"
                                    render={({ field }) => (
                                        <FormItem>
                                            <div
                                                onClick={() => onUpload()}
                                                className='w-full aspect-video relative flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 rounded-lg cursor-pointer hover:from-slate-200 hover:to-slate-300 transition-all border-2 border-dashed border-slate-300 hover:border-blue-400 group'
                                            >
                                                {!form.watch('cover') ? (
                                                    <div className='flex flex-col items-center gap-2 text-slate-500 group-hover:text-blue-600'>
                                                        <ImageIcon className='w-12 h-12 opacity-40 group-hover:opacity-60' />
                                                        <span className='text-sm font-medium'>Click to upload</span>
                                                    </div>
                                                ) : (
                                                    <div className='relative w-full h-full'>
                                                        <Image
                                                            src={getImageUrl(form.watch('cover')) || ''}
                                                            alt='cover'
                                                            fill
                                                            objectFit='cover'
                                                            className='rounded-lg'
                                                        />
                                                        <div className='absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 rounded-lg transition-all flex items-center justify-center group'>
                                                            <span className='text-white opacity-0 group-hover:opacity-100 transition-opacity'>Click to change</span>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            <p className='text-xs text-slate-500 mt-3 text-center'>Recommended size: 1200x630px</p>
                                        </FormItem>
                                    )}
                                />
                            </CardContent>
                        </Card>
                    </div>
                </form>
            </Form>

            {/* Content Editor Section */}
            <div className='mt-8'>
                <Card className='border-slate-200 shadow-md hover:shadow-lg transition-shadow'>
                    <CardHeader className='bg-gradient-to-r from-cyan-50 to-blue-50 border-b'>
                        <CardTitle>Content Editor</CardTitle>
                    </CardHeader>
                    <CardContent className='pt-6'>
                        {blogToEdit && <AddContent content={content} updateContent={updateContent} />}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
