import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { quizApi, type TakeDetail } from '@/services/api';
import { useSession } from '@/store/session';
import { recordStudy } from '@/features/home/activityStorage';

export function useTopics() {
  return useQuery({ queryKey: ['topics'], queryFn: quizApi.topics });
}

export function useQuizzes(filters: Parameters<typeof quizApi.list>[0], enabled = true) {
  return useQuery({ queryKey: ['quizzes', filters], queryFn: () => quizApi.list(filters), enabled });
}

export function useQuiz(id: number) {
  return useQuery({ queryKey: ['quiz', id], queryFn: () => quizApi.detail(id) });
}

export function useCreateQuiz() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: quizApi.create,
    retry: false,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['quizzes'] });
    },
  });
}

export function useStartTake(quizId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => quizApi.start(quizId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['takes'] });
    },
  });
}

export function useTakeHistory(page: number) {
  return useQuery({ queryKey: ['takes', page], queryFn: () => quizApi.history(page) });
}

export function useTake(id: number) {
  const { user } = useSession();
  const client = useQueryClient();
  const key = ['take', id];
  const result = useQuery({ queryKey: key, queryFn: () => quizApi.take(id) });
  const answer = useMutation({
    mutationFn: ({ questionId, answerId }: { questionId: number; answerId: number }) =>
      quizApi.answer(id, questionId, answerId),
    onMutate: () => client.cancelQueries({ queryKey: key }),
    onSuccess: (_data, input) => {
      client.setQueryData<TakeDetail>(key, (old) => {
        if (!old) return old;
        const questions = old.questions.map((question) =>
          question.id === input.questionId ? { ...question, selected_answer_id: input.answerId } : question,
        );
        return {
          ...old,
          questions,
          answered_count: questions.filter((question) => question.selected_answer_id !== null).length,
        };
      });
      void client.invalidateQueries({ queryKey: ['takes'] });
    },
  });
  const finish = useMutation({
    mutationFn: async () => {
      const take = await quizApi.finish(id);
      if (user) await recordStudy(user.id, `quiz:${id}`).catch(() => {});
      return take;
    },
    onMutate: () => client.cancelQueries({ queryKey: key }),
    onSuccess: (take) => {
      client.setQueryData(key, take);
      void client.invalidateQueries({ queryKey: ['takes'] });
    },
  });
  return { result, answer, finish };
}
