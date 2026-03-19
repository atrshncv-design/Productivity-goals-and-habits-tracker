'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { 
  Target, Flame, Check, Plus, Trash2, Calendar,
  LayoutDashboard, Sparkles, Star, X, Pencil,
  ChevronUp, ChevronDown, Bell, BellRing, Clock,
  LogOut, User, Settings
} from 'lucide-react'

// ==================== TYPES ====================
interface User {
  id: string
  email: string
  name: string
  avatar?: string
  notificationsEnabled: boolean
}

interface Habit {
  id: string
  name: string
  icon: string
  reminderTime: string | null
  completedDates: string[]
  createdAt: string
}

interface Goal {
  id: string
  title: string
  deadline: string
  reminderTime: string | null
  progress: number
  status: string
  createdAt: string
}

interface Task {
  id: string
  title: string
  priority: string
  dueDate: string | null
  dueTime: string | null
  reminderTime: string | null
  completed: boolean
  completedAt: string | null
  createdAt: string
}

// ==================== CONSTANTS ====================
const STORAGE_KEYS = {
  USER: 'tracker_user',
  HABITS: 'tracker_habits',
  GOALS: 'tracker_goals',
  TASKS: 'tracker_tasks',
}

const HABIT_ICONS = ['🎯', '💪', '📚', '🏃', '💧', '🧘', '💤', '🥗', '✍️', '🎨', '🎵', '🌱']
const MOTIVATIONAL_QUOTES = [
  "Каждый день — это новый шанс стать лучше!",
  "Маленькие шаги ведут к большим переменам.",
  "Дисциплина — это мост между целями и достижениями.",
  "Твой прогресс — это твоя победа!",
  "Начни там, где ты есть. Используй то, что имеешь.",
]

// ==================== UTILITIES ====================
const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2)
const getTodayString = () => new Date().toISOString().split('T')[0]
const isToday = (dateString: string) => dateString === getTodayString()
const formatDate = (date: string) => new Date(date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })

const getWeekDays = () => {
  const days: { date: string; dayName: string; dayNumber: number }[] = []
  const today = new Date()
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - today.getDay() + 1)
  for (let i = 0; i < 7; i++) {
    const day = new Date(startOfWeek)
    day.setDate(startOfWeek.getDate() + i)
    days.push({
      date: day.toISOString().split('T')[0],
      dayName: day.toLocaleDateString('ru-RU', { weekday: 'short' }),
      dayNumber: day.getDate(),
    })
  }
  return days
}

const calculateStreak = (completedDates: string[]) => {
  if (!completedDates || completedDates.length === 0) return 0
  const sortedDates = [...completedDates].sort().reverse()
  const today = getTodayString()
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayString = yesterday.toISOString().split('T')[0]
  if (sortedDates[0] !== today && sortedDates[0] !== yesterdayString) return 0
  let streak = 1
  let currentDate = new Date(sortedDates[0])
  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(currentDate)
    prevDate.setDate(prevDate.getDate() - 1)
    const prevDateString = prevDate.toISOString().split('T')[0]
    if (sortedDates[i] === prevDateString) {
      streak++
      currentDate = prevDate
    } else break
  }
  return streak
}

const isGoalOverdue = (deadline: string) => new Date(deadline) < new Date() && !isToday(deadline)

// ==================== LOCAL STORAGE HOOK ====================
function useLocalStorage<T>(key: string, initialValue: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue
    try {
      const item = localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch {
      return initialValue
    }
  })

  const setStoredValue = useCallback((newValue: T | ((prev: T) => T)) => {
    setValue(prev => {
      const valueToStore = newValue instanceof Function ? newValue(prev) : newValue
      if (typeof window !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(valueToStore))
      }
      return valueToStore
    })
  }, [key])

  return [value, setStoredValue]
}

// ==================== TIME PICKER ====================
function TimePicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) {
  const [hour, minute] = value ? value.split(':') : ['09', '00']
  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'))
  const minutes = ['00', '15', '30', '45']

  return (
    <div className="flex items-center gap-2">
      {label && <Label className="text-slate-600 text-sm">{label}</Label>}
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
        <select 
          value={hour}
          onChange={e => onChange(`${e.target.value}:${minute}`)}
          className="bg-transparent px-2 py-1 text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
        >
          {hours.map(h => <option key={h} value={h}>{h}</option>)}
        </select>
        <span className="text-slate-400">:</span>
        <select 
          value={minute}
          onChange={e => onChange(`${hour}:${e.target.value}`)}
          className="bg-transparent px-2 py-1 text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
        >
          {minutes.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
    </div>
  )
}

// ==================== AUTH SCREEN ====================
function AuthScreen({ onAuth }: { onAuth: (email: string, password: string, name?: string) => void }) {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await onAuth(email, password, isLogin ? undefined : name)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ошибка авторизации')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-slate-200/50 shadow-xl">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-purple-500 flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-purple-500/30 mx-auto mb-4">P</div>
            <h1 className="text-2xl font-bold text-slate-800">Tracker Pro</h1>
            <p className="text-slate-500 mt-1">{isLogin ? 'Войдите в аккаунт' : 'Создайте аккаунт'}</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <Label className="text-slate-700">Имя</Label>
                <Input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Ваше имя" className="mt-1" />
              </div>
            )}
            <div>
              <Label className="text-slate-700">Email</Label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@example.com" required className="mt-1" />
            </div>
            <div>
              <Label className="text-slate-700">Пароль</Label>
              <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Минимум 6 символов" required minLength={6} className="mt-1" />
            </div>
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            <Button type="submit" className="w-full bg-gradient-to-r from-emerald-500 to-purple-500 hover:from-emerald-600 hover:to-purple-600" disabled={loading}>
              {loading ? 'Загрузка...' : (isLogin ? 'Войти' : 'Зарегистрироваться')}
            </Button>
          </form>
          <p className="text-center text-slate-500 mt-6">
            {isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}{' '}
            <button onClick={() => { setIsLogin(!isLogin); setError('') }} className="text-purple-600 font-medium hover:underline">
              {isLogin ? 'Зарегистрироваться' : 'Войти'}
            </button>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

// ==================== MAIN APP ====================
export default function TrackerPro() {
  const [user, setUser] = useLocalStorage<User | null>(STORAGE_KEYS.USER, null)
  const [habits, setHabits] = useLocalStorage<Habit[]>(STORAGE_KEYS.HABITS, [])
  const [goals, setGoals] = useLocalStorage<Goal[]>(STORAGE_KEYS.GOALS, [])
  const [tasks, setTasks] = useLocalStorage<Task[]>(STORAGE_KEYS.TASKS, [])
  
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showSettings, setShowSettings] = useState(false)

  // Auth handlers
  const login = useCallback((email: string, password: string) => {
    setUser({
      id: generateId(),
      email,
      name: email.split('@')[0],
      notificationsEnabled: false,
    })
  }, [setUser])

  const register = useCallback((email: string, password: string, name: string) => {
    setUser({
      id: generateId(),
      email,
      name: name || email.split('@')[0],
      notificationsEnabled: false,
    })
  }, [setUser])

  const logout = useCallback(() => {
    setUser(null)
    setHabits([])
    setGoals([])
    setTasks([])
  }, [setUser, setHabits, setGoals, setTasks])

  const updateNotifications = useCallback((enabled: boolean) => {
    setUser(prev => prev ? { ...prev, notificationsEnabled: enabled } : null)
  }, [setUser])

  if (!user) {
    return <AuthScreen onAuth={(email, password, name) => name ? register(email, password, name) : login(email, password)} />
  }

  const tabs = [
    { key: 'dashboard', label: 'Главная', icon: LayoutDashboard },
    { key: 'habits', label: 'Привычки', icon: Target },
    { key: 'goals', label: 'Цели', icon: Sparkles },
    { key: 'tasks', label: 'Задачи', icon: Check },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/50 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-purple-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-purple-500/30">P</div>
              <div>
                <h1 className="font-bold text-slate-800 text-lg">Tracker Pro</h1>
                <p className="text-xs text-slate-500">{user.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowSettings(true)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                <Settings className="w-5 h-5 text-slate-400" />
              </button>
              <button onClick={logout} className="p-2 hover:bg-red-100 rounded-xl text-red-500 transition-colors">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-6 pb-28">
        {activeTab === 'dashboard' && <Dashboard habits={habits} goals={goals} tasks={tasks} />}
        {activeTab === 'habits' && <HabitsModule habits={habits} setHabits={setHabits} />}
        {activeTab === 'goals' && <GoalsModule goals={goals} setGoals={setGoals} />}
        {activeTab === 'tasks' && <TasksModule tasks={tasks} setTasks={setTasks} />}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-slate-200/50 z-50 shadow-lg shadow-slate-900/5">
        <div className="max-w-4xl mx-auto px-2">
          <div className="flex items-center justify-around py-2">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.key
              return (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`flex flex-col items-center py-2 px-4 rounded-2xl transition-all duration-300 relative ${isActive ? 'text-purple-600' : 'text-slate-400 hover:text-slate-600'}`}>
                  <span className={`p-2.5 rounded-xl transition-all duration-300 ${isActive ? 'bg-gradient-to-br from-emerald-100 to-purple-100 shadow-md' : ''}`}>
                    <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                  </span>
                  <span className="text-xs font-medium mt-1">{tab.label}</span>
                  {isActive && <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-1 bg-gradient-to-r from-emerald-400 to-purple-500 rounded-full" />}
                </button>
              )
            })}
          </div>
        </div>
      </nav>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Settings className="w-5 h-5" />Настройки</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-slate-700">Уведомления</Label>
                <p className="text-xs text-slate-500">Получать напоминания</p>
              </div>
              <Switch checked={user.notificationsEnabled} onCheckedChange={updateNotifications} />
            </div>
            <div className="p-4 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="font-medium text-slate-700">{user.name}</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ==================== DASHBOARD ====================
function Dashboard({ habits, goals, tasks }: { habits: Habit[]; goals: Goal[]; tasks: Task[] }) {
  const completedToday = tasks.filter(t => t.completedAt && isToday(t.completedAt))
  const activeGoals = goals.filter(g => g.status === 'active')
  const maxStreak = Math.max(...habits.map(h => calculateStreak(h.completedDates)), 0)
  const completedHabitsToday = habits.filter(h => h.completedDates?.includes(getTodayString())).length
  const quote = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)]

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Добро пожаловать! 👋</h1>
        <p className="text-slate-500">{new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </div>

      <Card className="bg-gradient-to-br from-slate-800 to-slate-900 text-white border-0 shadow-xl overflow-hidden relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-500/20 to-emerald-500/20 rounded-full blur-2xl" />
        <CardContent className="p-6 relative">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
            <span className="text-lg font-medium">Мысли дня</span>
          </div>
          <p className="text-white/90 italic text-center">"{quote}"</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200/50">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-emerald-700 mb-1">{completedToday.length}</div>
            <div className="text-sm text-emerald-600/80">Задач сегодня</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200/50">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-purple-700 mb-1">{completedHabitsToday}/{habits.length}</div>
            <div className="text-sm text-purple-600/80">Привычек</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-orange-50 to-amber-100 border-orange-200/50">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <span className="text-3xl font-bold text-orange-600">{maxStreak}</span>
              <Flame className="w-6 h-6 text-orange-500 fill-orange-500" />
            </div>
            <div className="text-sm text-orange-600/80">Макс. серия</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-50 to-cyan-100 border-blue-200/50">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-blue-700 mb-1">{activeGoals.length}</div>
            <div className="text-sm text-blue-600/80">Активных целей</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2"><Clock className="w-5 h-5 text-purple-500" />Предстоящие напоминания</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {habits.filter(h => h.reminderTime).map(h => (
              <div key={h.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2"><span>{h.icon}</span><span className="text-sm text-slate-700">{h.name}</span></div>
                <Badge variant="outline" className="text-purple-600 border-purple-200">{h.reminderTime}</Badge>
              </div>
            ))}
            {tasks.filter(t => t.reminderTime && !t.completed).map(t => (
              <div key={t.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-slate-400" /><span className="text-sm text-slate-700">{t.title}</span></div>
                <Badge variant="outline" className="text-purple-600 border-purple-200">{t.reminderTime}</Badge>
              </div>
            ))}
            {habits.filter(h => h.reminderTime).length === 0 && tasks.filter(t => t.reminderTime && !t.completed).length === 0 && (
              <p className="text-slate-400 text-center py-2 text-sm">Нет напоминаний</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ==================== HABITS MODULE ====================
function HabitsModule({ habits, setHabits }: { habits: Habit[]; setHabits: (v: Habit[] | ((prev: Habit[]) => Habit[])) => void }) {
  const [showModal, setShowModal] = useState(false)
  const [newHabit, setNewHabit] = useState({ name: '', icon: '🎯', reminderTime: '09:00' })
  const weekDays = getWeekDays()

  const addHabit = useCallback(() => {
    if (!newHabit.name.trim()) return
    setHabits(prev => [...prev, {
      id: generateId(),
      name: newHabit.name.trim(),
      icon: newHabit.icon,
      reminderTime: newHabit.reminderTime,
      completedDates: [],
      createdAt: new Date().toISOString(),
    }])
    setNewHabit({ name: '', icon: '🎯', reminderTime: '09:00' })
    setShowModal(false)
  }, [newHabit, setHabits])

  const toggleHabit = useCallback((habitId: string, date: string) => {
    setHabits(prev => prev.map(habit => {
      if (habit.id !== habitId) return habit
      const isCompleted = habit.completedDates.includes(date)
      return {
        ...habit,
        completedDates: isCompleted
          ? habit.completedDates.filter(d => d !== date)
          : [...habit.completedDates, date]
      }
    }))
  }, [setHabits])

  const deleteHabit = useCallback((habitId: string) => {
    setHabits(prev => prev.filter(h => h.id !== habitId))
  }, [setHabits])

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3"><Target className="w-7 h-7 text-purple-500" />Привычки</h2>
        <Button onClick={() => setShowModal(true)} className="bg-gradient-to-r from-emerald-500 to-purple-500 hover:from-emerald-600 hover:to-purple-600 text-white shadow-lg"><Plus className="w-4 h-4 mr-2" />Добавить</Button>
      </div>

      <Card className="border-slate-200/50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-700">Эта неделя</h3>
            <span className="text-sm text-slate-500">{new Date().toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map(day => (
              <div key={day.date} className={`text-center py-2 px-1 rounded-xl text-sm font-medium ${isToday(day.date) ? 'bg-gradient-to-r from-emerald-500 to-purple-500 text-white shadow-md' : 'text-slate-500 bg-slate-100'}`}>
                {day.dayName}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {habits.length === 0 ? (
          <Card className="border-slate-200/50">
            <CardContent className="py-12 text-center">
              <div className="text-5xl mb-4">🌱</div>
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Нет привычек</h3>
              <p className="text-slate-500 mb-4">Добавьте первую привычку для отслеживания</p>
              <Button onClick={() => setShowModal(true)} className="bg-gradient-to-r from-emerald-500 to-purple-500"><Plus className="w-4 h-4 mr-2" />Создать привычку</Button>
            </CardContent>
          </Card>
        ) : (
          habits.map((habit, index) => {
            const streak = calculateStreak(habit.completedDates)
            return (
              <Card key={habit.id} className="border-slate-200/50 animate-in slide-in-from-left duration-200" style={{ animationDelay: `${index * 0.05}s` }}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{habit.icon}</span>
                      <div>
                        <span className="font-semibold text-slate-800 text-lg">{habit.name}</span>
                        {habit.reminderTime && <div className="flex items-center gap-1 text-xs text-purple-500 mt-1"><Clock className="w-3 h-3" />{habit.reminderTime}</div>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {streak > 0 && <div className="flex items-center gap-1 px-3 py-1 bg-orange-100 rounded-full"><Flame className="w-4 h-4 text-orange-500 fill-orange-500" /><span className="font-bold text-orange-600">{streak}</span></div>}
                      <button onClick={() => deleteHabit(habit.id)} className="p-2 hover:bg-red-100 rounded-xl text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {weekDays.map(day => {
                      const isCompleted = habit.completedDates.includes(day.date)
                      return (
                        <button key={day.date} onClick={() => toggleHabit(habit.id, day.date)} className={`aspect-square rounded-xl flex items-center justify-center text-sm font-medium transition-all duration-150 ${isCompleted ? 'bg-gradient-to-br from-emerald-400 to-purple-500 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-purple-100'} ${isToday(day.date) ? 'ring-2 ring-purple-400 ring-offset-2' : ''}`}>
                          {isCompleted ? <Check className="w-4 h-4" /> : day.dayNumber}
                        </button>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Новая привычка</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-slate-700 mb-2 block">Название</Label>
              <Input value={newHabit.name} onChange={e => setNewHabit({...newHabit, name: e.target.value})} placeholder="Например: Утренняя зарядка" />
            </div>
            <div>
              <Label className="text-slate-700 mb-2 block">Иконка</Label>
              <div className="grid grid-cols-6 gap-2">
                {HABIT_ICONS.map(icon => (
                  <button key={icon} onClick={() => setNewHabit({...newHabit, icon})} className={`text-2xl p-3 rounded-xl transition-all ${newHabit.icon === icon ? 'bg-gradient-to-br from-emerald-400 to-purple-500 shadow-lg scale-110' : 'bg-slate-100 hover:bg-purple-100'}`}>{icon}</button>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-slate-700 mb-2 block">Напоминание</Label>
              <TimePicker value={newHabit.reminderTime} onChange={v => setNewHabit({...newHabit, reminderTime: v})} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowModal(false)}>Отмена</Button>
            <Button onClick={addHabit} disabled={!newHabit.name.trim()} className="bg-gradient-to-r from-emerald-500 to-purple-500">Создать</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ==================== GOALS MODULE ====================
function GoalsModule({ goals, setGoals }: { goals: Goal[]; setGoals: (v: Goal[] | ((prev: Goal[]) => Goal[])) => void }) {
  const [showModal, setShowModal] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [newGoal, setNewGoal] = useState({ title: '', deadline: '', reminderTime: '', progress: 0 })

  const addGoal = useCallback(() => {
    if (!newGoal.title.trim() || !newGoal.deadline) return
    setGoals(prev => [...prev, {
      id: generateId(),
      title: newGoal.title.trim(),
      deadline: newGoal.deadline,
      reminderTime: newGoal.reminderTime || null,
      progress: 0,
      status: 'active',
      createdAt: new Date().toISOString(),
    }])
    setNewGoal({ title: '', deadline: '', reminderTime: '', progress: 0 })
    setShowModal(false)
  }, [newGoal, setGoals])

  const updateProgress = useCallback((goalId: string, delta: number) => {
    setGoals(prev => prev.map(goal => {
      if (goal.id !== goalId) return goal
      const newProgress = Math.min(100, Math.max(0, goal.progress + delta))
      let status = goal.status
      if (newProgress === 100) status = 'completed'
      else if (isGoalOverdue(goal.deadline)) status = 'overdue'
      else status = 'active'
      return { ...goal, progress: newProgress, status }
    }))
  }, [setGoals])

  const deleteGoal = useCallback((goalId: string) => {
    setGoals(prev => prev.filter(g => g.id !== goalId))
  }, [setGoals])

  const openEditModal = useCallback((goal: Goal) => {
    setEditingGoal(goal)
    setNewGoal({ title: goal.title, deadline: goal.deadline.split('T')[0], reminderTime: goal.reminderTime || '', progress: goal.progress })
    setShowModal(true)
  }, [])

  const saveEdit = useCallback(() => {
    if (!editingGoal) return
    setGoals(prev => prev.map(goal => {
      if (goal.id !== editingGoal.id) return goal
      let status = 'active'
      if (newGoal.progress === 100) status = 'completed'
      else if (isGoalOverdue(newGoal.deadline)) status = 'overdue'
      return { ...goal, title: newGoal.title, deadline: newGoal.deadline, reminderTime: newGoal.reminderTime || null, progress: newGoal.progress, status }
    }))
    setEditingGoal(null)
    setShowModal(false)
  }, [editingGoal, newGoal, setGoals])

  const getStatusBadge = (goal: Goal) => {
    if (goal.status === 'completed') return <Badge className="bg-gradient-to-r from-emerald-100 to-purple-100 text-purple-700">Выполнено</Badge>
    if (goal.status === 'overdue' || isGoalOverdue(goal.deadline)) return <Badge className="bg-red-100 text-red-600">Просрочено</Badge>
    return <Badge className="bg-emerald-100 text-emerald-700">В работе</Badge>
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3"><Sparkles className="w-7 h-7 text-amber-500" />Цели</h2>
        <Button onClick={() => { setEditingGoal(null); setNewGoal({ title: '', deadline: '', reminderTime: '', progress: 0 }); setShowModal(true); }} className="bg-gradient-to-r from-emerald-500 to-purple-500 hover:from-emerald-600 hover:to-purple-600 text-white shadow-lg"><Plus className="w-4 h-4 mr-2" />Добавить</Button>
      </div>

      <div className="space-y-4">
        {goals.length === 0 ? (
          <Card className="border-slate-200/50">
            <CardContent className="py-12 text-center">
              <div className="text-5xl mb-4">🎯</div>
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Нет целей</h3>
              <p className="text-slate-500 mb-4">Поставьте первую цель</p>
              <Button onClick={() => setShowModal(true)} className="bg-gradient-to-r from-emerald-500 to-purple-500"><Plus className="w-4 h-4 mr-2" />Создать цель</Button>
            </CardContent>
          </Card>
        ) : (
          goals.map((goal, index) => (
            <Card key={goal.id} className="border-slate-200/50 animate-in slide-in-from-left duration-200" style={{ animationDelay: `${index * 0.05}s` }}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-800 text-lg mb-1">{goal.title}</h3>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-sm text-slate-500 flex items-center gap-1"><Calendar className="w-4 h-4" />{formatDate(goal.deadline)}</span>
                      {goal.reminderTime && <span className="text-xs text-purple-500 flex items-center gap-1"><Clock className="w-3 h-3" />{goal.reminderTime}</span>}
                      {getStatusBadge(goal)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEditModal(goal)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors"><Pencil className="w-4 h-4 text-slate-500" /></button>
                    <button onClick={() => deleteGoal(goal.id)} className="p-2 hover:bg-red-100 rounded-xl text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex-1"><Progress value={goal.progress} className="h-3" /></div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateProgress(goal.id, -10)} className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-purple-100 flex items-center justify-center transition-colors"><ChevronDown className="w-4 h-4" /></button>
                    <span className="text-sm font-bold text-slate-700 w-12 text-center">{goal.progress}%</span>
                    <button onClick={() => updateProgress(goal.id, 10)} className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-purple-100 flex items-center justify-center transition-colors"><ChevronUp className="w-4 h-4" /></button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editingGoal ? 'Редактировать цель' : 'Новая цель'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-slate-700 mb-2 block">Название</Label>
              <Input value={newGoal.title} onChange={e => setNewGoal({...newGoal, title: e.target.value})} placeholder="Например: Выучить новый язык" />
            </div>
            <div>
              <Label className="text-slate-700 mb-2 block">Дедлайн</Label>
              <Input type="date" value={newGoal.deadline} onChange={e => setNewGoal({...newGoal, deadline: e.target.value})} />
            </div>
            <div>
              <Label className="text-slate-700 mb-2 block">Напоминание</Label>
              <TimePicker value={newGoal.reminderTime || '09:00'} onChange={v => setNewGoal({...newGoal, reminderTime: v})} />
            </div>
            {editingGoal && (
              <div>
                <Label className="text-slate-700 mb-2 block">Прогресс: {newGoal.progress}%</Label>
                <input type="range" min="0" max="100" value={newGoal.progress} onChange={e => setNewGoal({...newGoal, progress: parseInt(e.target.value)})} className="w-full accent-purple-500" />
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setShowModal(false); setEditingGoal(null); }}>Отмена</Button>
            <Button onClick={editingGoal ? saveEdit : addGoal} disabled={!newGoal.title.trim() || !newGoal.deadline} className="bg-gradient-to-r from-emerald-500 to-purple-500">{editingGoal ? 'Сохранить' : 'Создать'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ==================== TASKS MODULE ====================
function TasksModule({ tasks, setTasks }: { tasks: Task[]; setTasks: (v: Task[] | ((prev: Task[]) => Task[])) => void }) {
  const [showModal, setShowModal] = useState(false)
  const [newTask, setNewTask] = useState({ title: '', priority: 'medium', dueDate: '', dueTime: '', reminderTime: '' })
  const [filter, setFilter] = useState('all')

  const addTask = useCallback(() => {
    if (!newTask.title.trim()) return
    setTasks(prev => [{
      id: generateId(),
      title: newTask.title.trim(),
      priority: newTask.priority,
      dueDate: newTask.dueDate || null,
      dueTime: newTask.dueTime || null,
      reminderTime: newTask.reminderTime || null,
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
    }, ...prev])
    setNewTask({ title: '', priority: 'medium', dueDate: '', dueTime: '', reminderTime: '' })
    setShowModal(false)
  }, [newTask, setTasks])

  const toggleTask = useCallback((taskId: string) => {
    setTasks(prev => prev.map(task => {
      if (task.id !== taskId) return task
      return { ...task, completed: !task.completed, completedAt: !task.completed ? new Date().toISOString() : null }
    }))
  }, [setTasks])

  const deleteTask = useCallback((taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId))
  }, [setTasks])

  const filteredTasks = useMemo(() => {
    let result = [...tasks]
    switch (filter) {
      case 'active': result = result.filter(t => !t.completed); break
      case 'completed': result = result.filter(t => t.completed); break
      case 'high': case 'medium': case 'low': result = result.filter(t => t.priority === filter); break
    }
    return result
  }, [tasks, filter])

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'high': return { bg: 'bg-gradient-to-r from-red-400 to-red-500', label: 'Высокий' }
      case 'medium': return { bg: 'bg-gradient-to-r from-amber-400 to-amber-500', label: 'Средний' }
      case 'low': return { bg: 'bg-gradient-to-r from-emerald-400 to-emerald-500', label: 'Низкий' }
      default: return { bg: 'bg-slate-200', label: '' }
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3"><Check className="w-7 h-7 text-emerald-500" />Задачи</h2>
        <Button onClick={() => setShowModal(true)} className="bg-gradient-to-r from-emerald-500 to-purple-500 hover:from-emerald-600 hover:to-purple-600 text-white shadow-lg"><Plus className="w-4 h-4 mr-2" />Добавить</Button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="border-slate-200/50"><CardContent className="p-4 text-center"><div className="text-2xl font-bold text-slate-700">{tasks.length}</div><div className="text-xs text-slate-500">Всего</div></CardContent></Card>
        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200/50"><CardContent className="p-4 text-center"><div className="text-2xl font-bold text-emerald-700">{tasks.filter(t => t.completed).length}</div><div className="text-xs text-emerald-600/80">Выполнено</div></CardContent></Card>
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200/50"><CardContent className="p-4 text-center"><div className="text-2xl font-bold text-purple-700">{tasks.filter(t => !t.completed).length}</div><div className="text-xs text-purple-600/80">В процессе</div></CardContent></Card>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4">
        {[
          { key: 'all', label: 'Все' },
          { key: 'active', label: 'Активные' },
          { key: 'completed', label: 'Выполненные' },
          { key: 'high', label: '🔴 Высокий' },
          { key: 'medium', label: '🟡 Средний' },
          { key: 'low', label: '🟢 Низкий' }
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)} className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${filter === f.key ? 'bg-gradient-to-r from-emerald-500 to-purple-500 text-white shadow-md' : 'bg-slate-100 hover:bg-purple-100 text-slate-600'}`}>{f.label}</button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <Card className="border-slate-200/50">
            <CardContent className="py-12 text-center">
              <div className="text-5xl mb-4">✅</div>
              <h3 className="text-lg font-semibold text-slate-700 mb-2">{filter === 'all' ? 'Нет задач' : 'Нет задач в этой категории'}</h3>
              <Button onClick={() => setShowModal(true)} className="bg-gradient-to-r from-emerald-500 to-purple-500"><Plus className="w-4 h-4 mr-2" />Создать задачу</Button>
            </CardContent>
          </Card>
        ) : (
          filteredTasks.map((task, index) => {
            const priorityStyle = getPriorityStyle(task.priority)
            return (
              <div key={task.id} className={`bg-white rounded-2xl p-4 shadow-md border border-slate-200/50 flex items-center gap-4 transition-all duration-150 ${task.completed ? 'opacity-60' : 'hover:shadow-lg'} animate-in slide-in-from-left`} style={{ animationDelay: `${index * 0.03}s` }}>
                <Checkbox checked={task.completed} onCheckedChange={() => toggleTask(task.id)} className="border-2 border-slate-300 data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-emerald-500 data-[state=checked]:to-purple-500 data-[state=checked]:border-transparent" />
                <div className="flex-1 min-w-0">
                  <span className={`font-medium block ${task.completed ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{task.title}</span>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <Badge className={`${priorityStyle.bg} text-white`}>{priorityStyle.label}</Badge>
                    {task.dueTime && <span className="text-xs text-purple-500 flex items-center gap-1"><Clock className="w-3 h-3" />{task.dueTime}</span>}
                    {task.reminderTime && <span className="text-xs text-slate-400 flex items-center gap-1"><Bell className="w-3 h-3" />{task.reminderTime}</span>}
                    {task.dueDate && <span className="text-xs text-slate-400">{formatDate(task.dueDate)}</span>}
                  </div>
                </div>
                <button onClick={() => deleteTask(task.id)} className="p-2 hover:bg-red-100 rounded-xl text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
              </div>
            )
          })
        )}
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Новая задача</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-slate-700 mb-2 block">Название</Label>
              <Input value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})} placeholder="Что нужно сделать?" />
            </div>
            <div>
              <Label className="text-slate-700 mb-2 block">Приоритет</Label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'high', label: 'Высокий', color: 'bg-red-500' },
                  { key: 'medium', label: 'Средний', color: 'bg-amber-500' },
                  { key: 'low', label: 'Низкий', color: 'bg-emerald-500' }
                ].map(p => (
                  <button key={p.key} onClick={() => setNewTask({...newTask, priority: p.key})} className={`p-3 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 ${newTask.priority === p.key ? 'bg-slate-800 text-white' : 'bg-slate-100 hover:bg-purple-100 text-slate-700'}`}>
                    <span className={`w-3 h-3 rounded-full ${p.color}`} />{p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-700 mb-2 block">Дата</Label>
                <Input type="date" value={newTask.dueDate} onChange={e => setNewTask({...newTask, dueDate: e.target.value})} />
              </div>
              <div>
                <Label className="text-slate-700 mb-2 block">Время</Label>
                <TimePicker value={newTask.dueTime || '09:00'} onChange={v => setNewTask({...newTask, dueTime: v})} />
              </div>
            </div>
            <div>
              <Label className="text-slate-700 mb-2 block">Напоминание</Label>
              <TimePicker value={newTask.reminderTime || '09:00'} onChange={v => setNewTask({...newTask, reminderTime: v})} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowModal(false)}>Отмена</Button>
            <Button onClick={addTask} disabled={!newTask.title.trim()} className="bg-gradient-to-r from-emerald-500 to-purple-500">Создать</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
