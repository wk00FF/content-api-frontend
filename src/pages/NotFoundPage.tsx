import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { FileQuestion } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12 animate-fade-in">
      <Card className="w-full max-w-md rounded-2xl border border-border bg-card p-2">
        <CardContent className="flex flex-col items-center gap-4 text-center pt-8 pb-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FileQuestion className="h-6 w-6" />
          </span>
          <h1 className="text-2xl font-bold">Страница не найдена</h1>
          <p className="text-sm text-muted-foreground">
            Запрашиваемая страница не существует или была удалена.
          </p>
          <Button asChild>
            <Link to="/">На главную</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
