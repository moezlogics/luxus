import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handleError } from "@/lib/api-helpers";
import { withAdmin } from '@/lib/middleware';
import { successResponse } from '@/lib/utils';
import { invalidate, TAGS } from "@/lib/cache";
import { FaqSchema } from '@/lib/validations';

// Admin screens only; the public site reads this data straight from the database.
async function getAll() {
    try {
        const items = await prisma.faq.findMany({ orderBy: { createdAt: 'desc' } });
        return NextResponse.json({ data: items });
    } catch (err) {
        return handleError(err, "load FAQs");
    }
}

const save = async (request: Request) => {
    try {
        const body = await request.json();
        const validatedData = FaqSchema.parse(body);

        const item = await prisma.faq.create({
            data: {
                question: validatedData.question,
                question_ar: validatedData.question_ar,
                answer: validatedData.answer,
                answer_ar: validatedData.answer_ar,
                isEnabled: validatedData.isEnabled,
            },
        });

        invalidate(TAGS.faq);

        return NextResponse.json(successResponse(item, 'saved'));
    } catch (err) {
        return handleError(err, "save the FAQ");
    }
};

export const POST = withAdmin(save);

export const GET = withAdmin(getAll);
