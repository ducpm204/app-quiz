import { useState } from 'react';
import { Brand, Button, Card, Field, Screen, Txt } from '@/components/ui';
import { useT } from '@/store/settings';
import { QuizResults } from './components';
import { useQuizzes } from './hooks';

export default function SearchScreen() {
  const { t } = useT();
  const [input, setInput] = useState('');
  const [q, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const result = useQuizzes({ q, page }, !!q);

  function search() {
    setQuery(input.trim());
    setPage(1);
  }

  return (
    <Screen>
      <Brand />
      <Txt variant="title">{t('home.search')}</Txt>
      <Field
        label={t('home.searchLabel')}
        placeholder={t('home.searchPlaceholder')}
        value={input}
        onChangeText={(value) => {
          setInput(value);
          if (!value.trim()) setQuery('');
        }}
        maxLength={100}
        returnKeyType="search"
        onSubmitEditing={search}
      />
      <Button title={t('home.search')} disabled={!input.trim()} onPress={search} />
      {q ? (
        <>
          <Txt variant="heading">{t('home.results')}</Txt>
          {result.data ? (
            <Txt variant="small" accessibilityLiveRegion="polite" className="text-muted">
              {t('home.quizCount', { count: result.data.meta.total })}
            </Txt>
          ) : null}
          <QuizResults
            result={result}
            page={page}
            onPageChange={setPage}
            empty={
              <Card>
                <Txt variant="heading">{t('home.noQuizzes')}</Txt>
              </Card>
            }
          />
        </>
      ) : null}
    </Screen>
  );
}
