import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Clock, 
  Tag, 
  CheckCircle2, 
  Circle, 
  Trash2, 
  X,
  Pencil,
  List,
  CalendarDays,
  MoreVertical
} from 'lucide-react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  parseISO,
  isToday,
  getDay,
  startOfDay,
  subDays
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { cn, CATEGORIES, DAY_COLORS, type AgendaEvent, type CategoryId } from './utils';

export default function App() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  // 1. Inicialização Infalível (Lazy Initializer)
  const [events, setEvents] = useState<AgendaEvent[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('meusEventos');
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log('%c Agenda: Dados carregados com sucesso! ', 'background: #065f46; color: #fff');
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {
      console.error('Erro no carregamento:', e);
    }
    return [];
  });

  const [isLoaded, setIsLoaded] = useState(false);

  // 2. Salvamento Automático
  useEffect(() => {
    localStorage.setItem('meusEventos', JSON.stringify(events));
    if (events.length > 0) {
      console.log('%c Agenda: Eventos salvos! Total: ' + events.length, 'background: #065f46; color: #fff');
    }
  }, [events]);

  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    if (typeof window === 'undefined') return startOfDay(new Date());
    const saved = localStorage.getItem('dataSelecionada');
    return saved ? parseISO(saved) : startOfDay(new Date());
  });

  useEffect(() => {
    localStorage.setItem('dataSelecionada', format(selectedDate, 'yyyy-MM-dd'));
  }, [selectedDate]);

  // 3. Relógio e Atualização automática do dia (Meia-noite)
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      const currentNow = new Date();
      
      // Verifica se o dia mudou comparando as strings de data
      const currentDayStr = format(currentNow, 'yyyy-MM-dd');
      const lastDayStr = format(now, 'yyyy-MM-dd');
      
      if (currentDayStr !== lastDayStr) {
        console.log('%c Agenda: O dia mudou! Atualizando para ' + currentDayStr, 'background: #065f46; color: #fff');
        
        const yesterday = subDays(currentNow, 1);
        
        // Se a data selecionada era o dia que acabou de passar, movemos para o novo hoje
        if (isSameDay(selectedDate, yesterday)) {
          setSelectedDate(startOfDay(currentNow));
          setCurrentMonth(currentNow);
        }
      }
      
      setNow(currentNow);
    }, 30000); // Atualiza a cada 30 segundos

    return () => clearInterval(interval);
  }, [now, selectedDate]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewAll, setViewAll] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    startTime: '09:00',
    categoryId: 'work' as CategoryId
  });

  // Update newEvent date when selectedDate changes (only for new events)
  useEffect(() => {
    if (!editingEventId) {
      setNewEvent(prev => ({ ...prev, date: format(selectedDate, 'yyyy-MM-dd') }));
    }
  }, [selectedDate, editingEventId]);

  // Save events to localStorage whenever they change
  // (Removido o useEffect antigo pois já adicionei o novo acima)

  // Calendar Logic
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = useMemo(() => {
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [startDate, endDate]);

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const selectedDateEvents = useMemo(() => {
    const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
    return events
      .filter(event => event.date === selectedDateStr)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [events, selectedDate]);

  const allEventsSorted = useMemo(() => {
    return [...events].sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      return a.startTime.localeCompare(b.startTime);
    });
  }, [events]);

  const displayedEvents = viewAll ? allEventsSorted : selectedDateEvents;

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title.trim()) return;

    if (editingEventId) {
      setEvents(prevEvents => 
        prevEvents.map(event => event.id === editingEventId ? {
          ...event,
          title: newEvent.title.trim(),
          description: newEvent.description.trim(),
          date: newEvent.date,
          startTime: newEvent.startTime,
          categoryId: newEvent.categoryId,
        } : event)
      );
    } else {
      const event: AgendaEvent = {
        id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
        title: newEvent.title.trim(),
        description: newEvent.description.trim(),
        date: newEvent.date,
        startTime: newEvent.startTime,
        categoryId: newEvent.categoryId,
        completed: false
      };
      setEvents(prevEvents => [...prevEvents, event]);
    }

    // Navegar para a data do evento para que ele não "suma" da vista
    const eventDate = parseISO(newEvent.date);
    setSelectedDate(eventDate);
    setCurrentMonth(eventDate);
    closeModal();
  };

  const openAddModal = () => {
    setNewEvent({
      title: '',
      description: '',
      date: format(selectedDate, 'yyyy-MM-dd'),
      startTime: format(new Date(), 'HH:mm'),
      categoryId: 'work'
    });
    setEditingEventId(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingEventId(null);
  };

  const handleEditClick = (event: AgendaEvent) => {
    setEditingEventId(event.id);
    setNewEvent({
      title: event.title,
      description: event.description || '',
      date: event.date,
      startTime: event.startTime,
      categoryId: event.categoryId
    });
    setIsModalOpen(true);
  };

  const toggleEventStatus = (id: string) => {
    setEvents(prevEvents => prevEvents.map(e => e.id === id ? { ...e, completed: !e.completed } : e));
  };

  const deleteEvent = (id: string) => {
    setEvents(prevEvents => prevEvents.filter(e => e.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row font-sans">
      {/* Sidebar - Calendar */}
      <aside className={cn(
        "w-full md:w-80 bg-white border-r border-stone-200 p-4 md:p-6 flex flex-col gap-6 md:gap-8",
        viewAll && "hidden md:flex"
      )}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 md:w-10 md:h-10 bg-emerald-700 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-900/20">
            <CalendarIcon className="text-white w-4 h-4 md:w-5 md:h-5" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl md:text-2xl font-serif font-bold text-emerald-950 tracking-tight leading-tight">Minha Agenda</h1>
            <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-600 uppercase tracking-widest">
              <Clock className="w-3 h-3" />
              <span>{format(now, 'HH:mm')} • {format(now, 'dd/MM/yyyy')}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-serif text-lg font-semibold capitalize italic">
              {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
            </h2>
            <div className="flex gap-1">
              <button 
                onClick={() => {
                  const today = new Date();
                  setCurrentMonth(today);
                  setSelectedDate(startOfDay(today));
                }}
                className="px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors uppercase tracking-wider"
              >
                Hoje
              </button>
              <button onClick={prevMonth} className="p-1 hover:bg-stone-100 rounded-lg transition-colors">
                <ChevronLeft className="w-5 h-5 text-stone-600" />
              </button>
              <button onClick={nextMonth} className="p-1 hover:bg-stone-100 rounded-lg transition-colors">
                <ChevronRight className="w-5 h-5 text-stone-600" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1">
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day, i) => (
              <div key={i}>{day}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 md:gap-1.5">
            {calendarDays.map((day, i) => {
              const dayStr = format(day, 'yyyy-MM-dd');
              const isSelected = format(selectedDate, 'yyyy-MM-dd') === dayStr;
              const isCurrentMonth = isSameMonth(day, monthStart);
              const hasEvents = events.some(e => e.date === dayStr);
              const isTodayDay = isToday(day);

              return (
                <button
                  key={i}
                  onClick={() => setSelectedDate(day)}
                  className={cn(
                    "relative h-8 w-8 md:h-9 md:w-9 rounded-full flex items-center justify-center text-xs md:text-sm transition-all",
                    !isCurrentMonth && "text-stone-300",
                    isCurrentMonth && "text-stone-700 hover:bg-emerald-50",
                    isSelected && "bg-emerald-700 text-white hover:bg-emerald-800 shadow-md shadow-emerald-900/20",
                    isTodayDay && !isSelected && "border border-emerald-300 text-emerald-700 font-bold"
                  )}
                >
                  {format(day, 'd')}
                  {hasEvents && !isSelected && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-500 rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-auto pt-4 md:pt-6 border-t border-stone-100">
          <div className="flex flex-col gap-3">
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Categorias</p>
            <div className="flex flex-wrap md:flex-col gap-x-4 gap-y-2">
              {CATEGORIES.map(cat => (
                <div key={cat.id} className="flex items-center gap-2 text-xs md:text-sm text-stone-600">
                  <div className={cn("w-2 h-2 rounded-full", cat.color)} />
                  {cat.name}
                </div>
              ))}
            </div>
          </div>
          
          <button 
            onClick={() => {
              if (confirm('Deseja realmente limpar todos os dados da agenda?')) {
                localStorage.clear();
                window.location.reload();
              }
            }}
            className="mt-6 w-full text-[10px] text-stone-300 hover:text-rose-400 transition-colors uppercase tracking-widest text-left"
          >
            Limpar todos os dados
          </button>
        </div>
      </aside>

      {/* Main Content - Daily Events */}
      <main className="flex-1 bg-stone-50 p-4 md:p-12 overflow-y-auto">
        <div className="max-w-3xl mx-auto flex flex-col gap-6 md:gap-8">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl md:text-4xl font-serif font-bold text-stone-900 capitalize leading-tight">
                {viewAll ? 'Todos os Compromissos' : format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
                {isSameDay(selectedDate, now) && !viewAll && (
                  <span className="ml-3 text-emerald-600 font-mono text-xl md:text-2xl align-middle opacity-80">
                    {format(now, 'HH:mm')}
                  </span>
                )}
              </h2>
              <p className="text-stone-500 font-medium text-sm md:text-base">
                {viewAll 
                  ? `${events.length} ${events.length === 1 ? 'compromisso no total' : 'compromissos no total'}`
                  : `${selectedDateEvents.length} ${selectedDateEvents.length === 1 ? 'compromisso' : 'compromissos'} para hoje`
                }
              </p>
            </div>
            <div className="flex items-center gap-2 md:gap-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setViewAll(!viewAll)}
                className={cn(
                  "flex-1 sm:flex-none px-4 md:px-6 py-2.5 md:py-3 rounded-xl md:rounded-2xl flex items-center justify-center gap-2 font-semibold transition-all text-sm md:text-base",
                  viewAll 
                    ? "bg-stone-200 text-stone-700 hover:bg-stone-300" 
                    : "bg-white text-emerald-700 border border-emerald-100 hover:bg-emerald-50 shadow-sm"
                )}
              >
                {viewAll ? <CalendarDays className="w-4 h-4 md:w-5 md:h-5" /> : <List className="w-4 h-4 md:w-5 md:h-5" />}
                <span className="whitespace-nowrap">{viewAll ? 'Ver Diário' : 'Ver Todos'}</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={openAddModal}
                className="flex-1 sm:flex-none bg-emerald-700 text-white px-4 md:px-6 py-2.5 md:py-3 rounded-xl md:rounded-2xl flex items-center justify-center gap-2 font-semibold shadow-xl shadow-emerald-900/20 hover:bg-emerald-800 transition-colors text-sm md:text-base"
              >
                <Plus className="w-4 h-4 md:w-5 md:h-5" />
                <span className="whitespace-nowrap">Novo Evento</span>
              </motion.button>
            </div>
          </header>

          <div className="flex flex-col gap-4">
            <AnimatePresence mode="popLayout">
              {displayedEvents.length > 0 ? (
                displayedEvents.map((event) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={cn(
                      "group bg-white p-5 rounded-3xl border-l-4 border-y border-r border-stone-200 flex items-start gap-4 transition-all hover:shadow-lg hover:shadow-stone-200/50",
                      (() => {
                        const [y, m, d] = event.date.split('-').map(Number);
                        return DAY_COLORS[getDay(new Date(y, m - 1, d))];
                      })(),
                      event.completed && "opacity-60 grayscale-[0.5]"
                    )}
                  >
                    <button 
                      onClick={() => toggleEventStatus(event.id)}
                      className="mt-1 text-emerald-600 hover:text-emerald-700 transition-colors"
                    >
                      {event.completed ? (
                        <CheckCircle2 className="w-6 h-6 fill-emerald-50" />
                      ) : (
                        <Circle className="w-6 h-6" />
                      )}
                    </button>

                    <div className="flex-1 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          {viewAll && (
                            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1">
                              {format(parseISO(event.date), "EEEE, d 'de' MMM", { locale: ptBR })}
                            </span>
                          )}
                          <h3 className={cn(
                            "text-lg font-bold text-stone-800",
                            event.completed && "line-through text-stone-400"
                          )}>
                            {event.title}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1">
                          <button 
                            onClick={() => handleEditClick(event)}
                            className="p-2 text-stone-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                            title="Editar"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => deleteEvent(event.id)}
                            className="p-2 text-stone-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-stone-500 font-medium">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-stone-400" />
                          {event.startTime}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className={cn("w-2 h-2 rounded-full", CATEGORIES.find(c => c.id === event.categoryId)?.color)} />
                          {CATEGORIES.find(c => c.id === event.categoryId)?.name}
                        </div>
                      </div>

                      {event.description && (
                        <p className="text-sm text-stone-500 mt-2 leading-relaxed">
                          {event.description}
                        </p>
                      )}
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="py-20 flex flex-col items-center justify-center text-stone-400 gap-4">
                  <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center">
                    <CalendarIcon className="w-8 h-8" />
                  </div>
                  <p className="font-medium italic font-serif text-lg">
                    {viewAll ? 'Você ainda não tem compromissos agendados.' : 'Nenhum compromisso agendado para este dia.'}
                  </p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Modal - Add Event */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-emerald-950/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-serif font-bold text-stone-900 italic">
                    {editingEventId ? 'Editar Compromisso' : 'Novo Compromisso'}
                  </h3>
                  <button 
                    onClick={closeModal}
                    className="p-2 hover:bg-stone-100 rounded-full transition-colors"
                  >
                    <X className="w-6 h-6 text-stone-400" />
                  </button>
                </div>

                <form onSubmit={handleAddEvent} className="flex flex-col gap-6">
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Título</label>
                    <input
                      autoFocus
                      type="text"
                      placeholder="Ex: Reunião de Planejamento"
                      className="w-full bg-stone-50 border-none rounded-2xl p-4 text-stone-800 placeholder:text-stone-300 focus:ring-2 focus:ring-emerald-500 transition-all font-medium"
                      value={newEvent.title}
                      onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="flex flex-col gap-2">
                      <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Data</label>
                      <input
                        type="date"
                        className="w-full bg-stone-50 border-none rounded-2xl p-4 text-stone-800 focus:ring-2 focus:ring-emerald-500 transition-all font-medium"
                        value={newEvent.date}
                        onChange={e => setNewEvent({...newEvent, date: e.target.value})}
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Horário de Início</label>
                      <input
                        type="time"
                        className="w-full bg-stone-50 border-none rounded-2xl p-4 text-stone-800 focus:ring-2 focus:ring-emerald-500 transition-all font-medium"
                        value={newEvent.startTime}
                        onChange={e => setNewEvent({...newEvent, startTime: e.target.value})}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Categoria</label>
                    <div className="flex flex-wrap gap-2">
                      {CATEGORIES.map(cat => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setNewEvent({...newEvent, categoryId: cat.id})}
                          className={cn(
                            "flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all border-2",
                            newEvent.categoryId === cat.id 
                              ? "bg-emerald-50 border-emerald-600 text-emerald-700" 
                              : "bg-white border-stone-100 text-stone-400 hover:border-stone-200"
                          )}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Descrição (Opcional)</label>
                    <textarea
                      placeholder="Adicione detalhes..."
                      rows={3}
                      className="w-full bg-stone-50 border-none rounded-2xl p-4 text-stone-800 placeholder:text-stone-300 focus:ring-2 focus:ring-emerald-500 transition-all font-medium resize-none"
                      value={newEvent.description}
                      onChange={e => setNewEvent({...newEvent, description: e.target.value})}
                    />
                  </div>

                  <button
                    type="submit"
                    className="mt-4 bg-emerald-700 text-white py-4 rounded-2xl font-bold shadow-xl shadow-emerald-900/20 hover:bg-emerald-800 transition-all active:scale-[0.98]"
                  >
                    {editingEventId ? 'Atualizar Compromisso' : 'Salvar Compromisso'}
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
