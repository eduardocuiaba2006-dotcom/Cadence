import type {
  AppLanguage,
  AssignmentKind,
  AssignmentStatus,
  CalendarEventCategory,
  HabitCategory,
  IdeaKind,
  MealType,
  NavSection,
  TaskCategory,
  TaskPriority,
  ThemeMode,
  WorkoutExercise,
} from '../types';

export interface Translations {
  common: {
    loadingApp: string;
    workspace: string;
    cancel: string;
    working: string;
    saving: string;
    closeDialog: string;
    all: string;
    actions: string;
    date: string;
    title: string;
    type: string;
    notes: string;
    notesOptional: string;
    light: string;
    amoled: string;
    system: string;
    lightMode: string;
    amoledDarkMode: string;
    switchToLight: string;
    switchToDark: string;
    switchToAmoled: string;
    language: string;
    portugueseBr: string;
    english: string;
    switchLanguageAria: string;
    deviceStorageSession: string;
    plannerUser: string;
    thereFallback: string;
    errorHeading: string;
    errorFallback: string;
    reloadApp: string;
  };
  nav: Record<NavSection, string>;
  shell: {
    openMenu: string;
    closeMenu: string;
    closeBackdrop: string;
    mobileNav: string;
    primaryNav: string;
    openAppearance: string;
    appearance: string;
    themeAndGoals: string;
    popupBlocked: string;
    storageFull: string;
    saveFailed: string;
    dismissNotice: string;
    signInFailed: string;
    signInCancelled: string;
  };
  landing: {
    eyebrow: string;
    headline: string;
    subtitle: string;
    signInWithGoogle: string;
    connectingToGoogle: string;
    continueOnDevice: string;
    privacyNote: string;
    accentColorPreviewAria: string;
    setAccentAria: (name: string) => string;
    unlocksHeading: string;
    unlocksSubtitle: string;
    capabilities: {
      calendar: { title: string; description: string };
      tasks: { title: string; description: string };
      habits: { title: string; description: string };
      fitness: { title: string; description: string };
      studio: { title: string; description: string };
      college: { title: string; description: string };
    };
  };
  appearance: {
    dialogTitle: string;
    closeAria: string;
    languageSection: string;
    languageHint: string;
    themeModeSection: string;
    amoledHint: string;
    accentColorSection: string;
    customColor: string;
    customHexAria: string;
    colorPickerAria: string;
    hexError: string;
    weightUnitSection: string;
    kilograms: string;
    pounds: string;
    nutritionGoalsSection: string;
    caloriesLabel: string;
    proteinLabel: string;
    carbsLabel: string;
    fatLabel: string;
    waterLabel: string;
    saveChanges: string;
    savingChanges: string;
    signedInAs: string;
    localDeviceMode: string;
    signInForCloudSync: string;
    signOut: string;
    accentNames: Record<string, string>;
    themeModes: Record<ThemeMode, string>;
  };
  reminders: {
    section: string;
    description: string;
    enable: string;
    permissionDenied: string;
    scheduleFailed: string;
    eventLead: string;
    eventLeadOption: (minutes: number) => string;
    dailyTime: string;
    dailyHint: string;
    habits: string;
    habitTime: string;
    dailyTitle: (count: number) => string;
    tomorrowPrefix: string;
    andMore: (count: number) => string;
    eventBody: (time: string, location: string) => string;
    habitsTitle: string;
    channelName: string;
  };
  backup: {
    section: string;
    description: string;
    exportBtn: string;
    importBtn: string;
    lastBackup: (date: string) => string;
    neverBackedUp: string;
    exported: string;
    cancelled: string;
    exportFailed: string;
    invalidFile: string;
    confirm: (count: number, date: string) => string;
    skipped: (count: number) => string;
    confirmBtn: string;
    imported: (count: number) => string;
  };
  dashboard: {
    greeting: (firstName: string) => string;
    quickTask: string;
    logWorkout: string;
    dailyGoalsAria: string;
    tasksCompleted: string;
    habitsCheckedToday: string;
    nutritionTarget: string;
    proteinGram: (grams: number) => string;
    training: string;
    workouts7d: (count: number) => string;
    stepsUnit: string;
    todaySchedule: string;
    openCalendar: string;
    noEventsToday: string;
    scheduleEvent: string;
    allDay: string;
    priorityTasks: string;
    viewAllTasks: string;
    noOpenTasks: string;
    addFirstTask: string;
    markTaskCompleteAria: (title: string) => string;
    prioritySuffix: (priorityLabel: string) => string;
    dailyHabits: string;
    manage: string;
    noHabitsYet: string;
    createFirstHabit: string;
    toggleHabitAria: (done: boolean, name: string) => string;
    streakDays: (days: number) => string;
    upcomingCollegeWork: string;
    collegeHub: string;
    noPendingAssignments: string;
    openCollegeHub: string;
  };
  calendar: {
    title: string;
    subtitle: string;
    newEvent: string;
    allCategories: string;
    categoryFilterAria: string;
    categoryLabel: string;
    prevMonthAria: string;
    nextMonthAria: string;
    showCollegeDeadlines: string;
    today: string;
    weekdays: [string, string, string, string, string, string, string];
    cellAria: (iso: string, eventCount: number, deadlineCount: number) => string;
    duePrefix: string;
    moreCount: (count: number) => string;
    daySummary: (eventsCount: number, deadlinesCount: number) => string;
    addEventOnDateAria: (iso: string) => string;
    editEventTitle: string;
    newEventTitle: string;
    titlePlaceholder: string;
    allDayEvent: string;
    startTime: string;
    endTime: string;
    locationOptional: string;
    locationPlaceholder: string;
    saveChanges: string;
    addEventBtn: string;
    errTitleRequired: string;
    errDateRequired: string;
    errEndBeforeStart: string;
    errSaveFailed: string;
    emptyDay: string;
    editEventAria: (summary: string) => string;
    deleteEventAria: (summary: string) => string;
    collegeDeadlinesOnDate: string;
    confirmDeleteTitle: string;
    confirmDeleteDesc: string;
    detailEvent: (summary: string) => string;
    detailTime: (dateIso: string, timeLabel: string) => string;
    confirmDeleteBtn: string;
  };
  tasks: {
    title: string;
    subtitle: (openCount: number, completedCount: number) => string;
    statusTabs: { all: string; active: string; completed: string };
    taskTitleLabel: string;
    taskTitlePlaceholder: string;
    categoryLabel: string;
    priorityLabel: string;
    dueDateLabel: string;
    notesPlaceholder: string;
    adding: string;
    addTask: string;
    errTitleRequired: string;
    searchAria: string;
    searchPlaceholder: string;
    emptyNoneTitle: string;
    emptyFilteredTitle: string;
    emptyNoneDesc: string;
    emptyFilteredDesc: string;
    toggleTaskAria: (completed: boolean, title: string) => string;
    deleteTaskAria: (title: string) => string;
  };
  habits: {
    title: string;
    subtitle: (doneToday: number, total: number) => string;
    newHabitLabel: string;
    newHabitPlaceholder: string;
    categoryLabel: string;
    weeklyGoalLabel: string;
    daysPerWeekOption: (days: number) => string;
    addHabit: string;
    errNameRequired: string;
    emptyTitle: string;
    emptyDesc: string;
    colHabit: string;
    colStreak: string;
    colGoal7d: string;
    bestStreak: (days: number) => string;
    toggleDateAria: (checked: boolean, name: string, iso: string) => string;
    deleteHabitAria: (name: string) => string;
  };
  fitness: {
    title: string;
    subtitle: string;
    tabsAria: string;
    tabWorkouts: string;
    tabHealthSync: string;
    tabNutrition: string;
    activeSessionTimer: string;
    pauseTimerAria: string;
    startTimerAria: string;
    resetTimerAria: string;
    pause: string;
    start: string;
    restCountdown: string;
    ready: string;
    clear: string;
    aiBuilderAria: string;
    aiBuilderTitle: string;
    aiBuilderHint: string;
    aiPromptLabel: string;
    aiPromptPlaceholder: string;
    aiQuickPrompts: string[];
    durationLabel: string;
    equipmentLabel: string;
    intensityLabel: string;
    equipmentOptions: Record<string, string>;
    intensityOptions: Record<string, string>;
    aiFooterHint: string;
    buildingWorkout: string;
    generateWorkout: string;
    aiPromptTooShort: string;
    aiGenerateError: string;
    aiSaveError: string;
    exercisesCount: (count: number) => string;
    loadIntoSession: string;
    saveWorkout: string;
    warmupPrefix: string;
    bodyweightShort: string;
    logSessionTitle: string;
    loadSplitLabel: string;
    splitLabels: Record<'Push' | 'Pull' | 'Legs', string>;
    routineTemplates: Record<'Push' | 'Pull' | 'Legs', { title: string; exercises: WorkoutExercise[] }>;
    sessionTitleLabel: string;
    sessionTitlePlaceholder: string;
    durationMinLabel: string;
    addExerciseSetsLabel: string;
    exerciseLabel: string;
    exercisePlaceholder: string;
    muscleLabel: string;
    defaultMuscle: string;
    setsLabel: string;
    repsLabel: string;
    loadLabel: (unit: string) => string;
    addExerciseBtn: string;
    sessionVolume: (vol: string, unit: string) => string;
    exerciseRowVol: (vol: string, unit: string) => string;
    exerciseRow1rm: (orm: number, unit: string) => string;
    removeExerciseAria: (name: string) => string;
    estCaloriesLabel: string;
    sessionNotesLabel: string;
    sessionNotesPlaceholder: string;
    errExerciseNameRequired: string;
    errWorkoutTitleRequired: string;
    personalRecordsTitle: string;
    personalRecordsEmpty: string;
    bestSetPrefix: string;
    recentSessionsTitle: (count: number) => string;
    syncToGoogleHealthLink: string;
    recentSessionsEmpty: string;
    syncedBadge: string;
    syncWorkoutAria: (title: string) => string;
    syncWorkoutTitle: string;
    deleteWorkoutAria: (title: string) => string;
    sessionExerciseSummary: (count: number, vol: string, unit: string) => string;
    // Tab 2: Health Sync
    healthSyncHeading: string;
    healthSyncIntro1: string;
    healthSyncIntroTcx: string;
    healthSyncIntro2: string;
    healthSyncIntroJson: string;
    healthSyncIntro3: string;
    noWorkoutsReady: string;
    allWorkoutsExported: string;
    workoutsReadyToSync: (count: number) => string;
    syncedSummary: (syncedCount: number, totalCount: number) => string;
    syncUnsyncedBtn: (count: number) => string;
    exportAllTcxBtn: string;
    healthConnectJsonBtn: string;
    healthSyncEmptyDesc: string;
    buildWorkoutBtn: string;
    exportedOn: (date: string) => string;
    syncTcxBtn: string;
    jsonBtn: string;
    copyJsonAria: (title: string) => string;
    previewJsonAria: (title: string) => string;
    savedReadyToSyncNotice: (title: string) => string;
    exportedTcxNotice: (count: number, filename: string) => string;
    exportedJsonNotice: (count: number, filename: string) => string;
    sharedToDeviceNotice: (title: string) => string;
    exportCancelledNotice: string;
    exportFailedNotice: string;
    shareWorkoutText: (title: string, durationMin: number) => string;
    clipboardUnavailableNotice: string;
    howToSyncTitle: string;
    howToStep1Prefix: string;
    howToStep1Bold1: string;
    howToStep1Mid: string;
    howToStep1Bold2: string;
    howToStep1Suffix: string;
    howToStep2Prefix: string;
    howToStep2Bold1: string;
    howToStep2Mid1: string;
    howToStep2Bold2: string;
    howToStep2Mid2: string;
    howToStep2Bold3: string;
    howToStep2Suffix: string;
    howToStep3Prefix: string;
    howToStep3Bold: string;
    howToStep3Mid: string;
    howToStep3And: string;
    howToStep3Suffix: string;
    exerciseTypeLabels: Record<string, string>;
    dailyVitalsTitle: string;
    stepsLabel: string;
    activeKcalLabel: string;
    sleepHoursLabel: string;
    restingHrLabel: string;
    saveDailyVitalsBtn: string;
    // Tab 3: Nutrition
    viewingDateLabel: string;
    calories: string;
    protein: string;
    carbs: string;
    fat: string;
    macroOver: (amount: number, unit: string) => string;
    macroLeft: (amount: number, unit: string) => string;
    mealOrFoodLabel: string;
    mealOrFoodPlaceholder: string;
    mealLabel: string;
    kcalShort: string;
    proteinShort: string;
    carbsShort: string;
    fatShort: string;
    logMealBtn: string;
    errMealNameRequired: string;
    noMealsLogged: (date: string) => string;
    colMeal: string;
    colType: string;
    deleteMealAria: (name: string) => string;
  };
  studio: {
    title: string;
    subtitle: string;
    titlePlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    paletteSwatchLabel: string;
    addSwatchBtn: string;
    hideSketchPad: string;
    attachQuickSketch: string;
    saveEntry: string;
    removeSwatchAria: (hex: string) => string;
    setBrushColorAria: (hex: string) => string;
    brushWidthAria: string;
    brushFine: string;
    brushMedium: string;
    brushBold: string;
    undoAria: string;
    undo: string;
    clearAria: string;
    clear: string;
    errTitleRequired: string;
    searchAria: string;
    searchPlaceholder: string;
    emptySpaceTitle: string;
    emptyFilteredTitle: string;
    emptySpaceDesc: string;
    emptyFilteredDesc: string;
    pinnedBadge: string;
    togglePinAria: (pinned: boolean, title: string) => string;
    deleteIdeaAria: (title: string) => string;
    sketchAria: (title: string) => string;
    copyColorAria: (hex: string) => string;
    copied: string;
  };
  college: {
    title: string;
    subtitle: (coursesCount: number, pendingWorks: number, notesCount: number) => string;
    tabsAria: string;
    tabAssignments: string;
    tabNotes: string;
    tabCourses: string;
    allCourses: string;
    emptyCoursePromptTitle: string;
    emptyCoursePromptDesc: string;
    addCourseBtn: string;
    workTitleLabel: string;
    workTitlePlaceholder: string;
    courseLabel: string;
    dueDateLabel: string;
    weightPctShort: string;
    submissionNoteLabel: string;
    submissionNotePlaceholder: string;
    addWorkBtn: string;
    errAddCourseFirst: string;
    errWorkTitleRequired: string;
    emptyAssignments: string;
    weightSuffix: (pct: number) => string;
    markStatusBtn: (nextStatusLabel: string) => string;
    lockedTitle: string;
    lockedLabel: string;
    deleteAssignmentAria: (title: string) => string;
    newClassNoteTitle: string;
    lectureTitleLabel: string;
    lectureTitlePlaceholder: string;
    generalStudy: string;
    lectureDateLabel: string;
    keyTopicsLabel: string;
    keyTopicsPlaceholder: string;
    noteContentPlaceholder: string;
    errNoteTitleRequired: string;
    saveClassNoteBtn: string;
    searchNotesAria: string;
    searchNotesPlaceholder: string;
    emptyNotes: string;
    deleteNoteAria: (title: string) => string;
    topicsPrefix: string;
    courseCodeLabel: string;
    courseCodePlaceholder: string;
    courseTitleLabel: string;
    courseTitlePlaceholder: string;
    professorLabel: string;
    professorPlaceholder: string;
    scheduleRoomLabel: string;
    scheduleRoomPlaceholder: string;
    creditsLabel: string;
    semesterLabel: string;
    errCourseRequired: string;
    emptyCourses: string;
    creditsCount: (credits: number) => string;
    deleteCourseAria: (code: string) => string;
    instructorPrefix: string;
    schedulePrefix: string;
    termPrefix: string;
    pendingWorksCount: (count: number) => string;
    notesCountLabel: (count: number) => string;
    confirmSubmitTitle: string;
    confirmSubmitDesc: string;
    detailWork: (title: string) => string;
    detailDueWeight: (dueDate: string, weightPct: number) => string;
    confirmSubmitBtn: string;
  };
  enums: {
    calendarCategory: Record<CalendarEventCategory, string>;
    taskCategory: Record<TaskCategory, string>;
    taskPriority: Record<TaskPriority, string>;
    habitCategory: Record<HabitCategory, string>;
    mealType: Record<MealType, string>;
    ideaKind: Record<IdeaKind, string>;
    assignmentKind: Record<AssignmentKind, string>;
    assignmentStatus: Record<AssignmentStatus, string>;
  };
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  'pt-BR': {
    common: {
      loadingApp: 'Carregando Cadence...',
      workspace: 'Espaço',
      cancel: 'Cancelar',
      working: 'Processando...',
      saving: 'Salvando...',
      closeDialog: 'Fechar diálogo de confirmação',
      all: 'Todos',
      actions: 'Ações',
      date: 'Data',
      title: 'Título',
      type: 'Tipo',
      notes: 'Notas',
      notesOptional: 'Notas (opcional)',
      light: 'Claro',
      amoled: 'AMOLED',
      system: 'Sistema',
      lightMode: 'Modo claro',
      amoledDarkMode: 'Modo escuro AMOLED',
      switchToLight: 'Mudar para o modo claro',
      switchToDark: 'Mudar para o modo escuro',
      switchToAmoled: 'Mudar para o modo escuro AMOLED',
      language: 'Idioma',
      portugueseBr: 'Português (BR)',
      english: 'English',
      switchLanguageAria: 'Alterar idioma do aplicativo',
      deviceStorageSession: 'Salvo neste dispositivo',
      plannerUser: 'Usuário do Cadence',
      thereFallback: 'você',
      errorHeading: 'Algo deu errado',
      errorFallback: 'Ocorreu um erro inesperado.',
      reloadApp: 'Recarregar Cadence',
    },
    nav: {
      dashboard: 'Painel',
      calendar: 'Calendário',
      tasks: 'Tarefas',
      habits: 'Hábitos',
      fitness: 'Treino e Nutrição',
      studio: 'Estúdio de Ideias',
      college: 'Faculdade',
    },
    shell: {
      openMenu: 'Abrir menu de navegação',
      closeMenu: 'Fechar menu de navegação',
      closeBackdrop: 'Fechar fundo do menu móvel',
      mobileNav: 'Navegação móvel',
      primaryNav: 'Navegação principal',
      openAppearance: 'Abrir aparência e configurações',
      appearance: 'Aparência',
      themeAndGoals: 'Tema e Metas',
      storageFull:
        'A memória do dispositivo está cheia e a última alteração não foi salva. Libere espaço ou apague itens antigos.',
      saveFailed: 'Não foi possível salvar a última alteração. Tente novamente.',
      dismissNotice: 'Fechar aviso',
      popupBlocked:
        'Os pop-ups foram bloqueados pelo navegador. Libere os pop-ups para este site e tente novamente.',
      signInFailed: 'Não foi possível concluir o login com o Google. Tente novamente ou use no dispositivo.',
      signInCancelled: 'O login foi cancelado. Entre com o Google ou continue usando neste dispositivo.',
    },
    landing: {
      eyebrow: 'Planejador Pessoal e Espaço Universitário',
      headline: 'Um espaço calmo para sua agenda, estudos, treinos e ideias.',
      subtitle:
        'Organize seu calendário integrado, tarefas, hábitos, treinos com IA, nutrição, ideias de design e matérias da faculdade em um só lugar — salvo na nuvem ou direto neste dispositivo.',
      signInWithGoogle: 'Entrar com o Google',
      connectingToGoogle: 'Conectando ao Google...',
      continueOnDevice: 'Usar neste dispositivo',
      privacyNote:
        'O calendário funciona de forma 100% independente, sem precisar do Google Agenda. Entre com o Google para sincronizar na nuvem ou use direto no dispositivo.',
      accentColorPreviewAria: 'Prévia de cor de destaque',
      setAccentAria: (name) => `Definir cor de destaque como ${name}`,
      unlocksHeading: 'Tudo incluído no seu Cadence',
      unlocksSubtitle:
        'Todos os módulos organizados em um só lugar, com cores de destaque personalizadas e modo escuro AMOLED.',
      capabilities: {
        calendar: {
          title: 'Calendário Integrado',
          description:
            'Crie, edite e filtre eventos por categoria de cor no seu próprio calendário, com sobreposição dos prazos da faculdade.',
        },
        tasks: {
          title: 'Tarefas e Metas Diárias',
          description:
            'Priorize trabalho, rotina pessoal e demandas da faculdade em uma visão diária limpa.',
        },
        habits: {
          title: 'Sequência de Hábitos',
          description:
            'Acompanhe hábitos recorrentes em uma grade de 7 dias com métricas de sequência ao vivo.',
        },
        fitness: {
          title: 'Treinos com IA, Google Saúde e Nutrição',
          description:
            'Gere treinos personalizados com IA, envie sessões para o Google Saúde / Health Connect e registre seus macros.',
        },
        studio: {
          title: 'Estúdio de Ideias e Design',
          description:
            'Guarde conceitos, paletas de cores e rascunhos vetoriais rápidos sempre que surgir inspiração.',
        },
        college: {
          title: 'Central da Faculdade',
          description:
            'Organize matérias, anotações de aula e trabalhos ou projetos que precisam ser entregues.',
        },
      },
    },
    appearance: {
      dialogTitle: 'Configurações',
      closeAria: 'Fechar configurações de aparência',
      languageSection: 'Idioma',
      languageHint: 'Traduz toda a interface, datas e treinos gerados pela IA.',
      themeModeSection: 'Modo do tema',
      amoledHint:
        'O modo escuro usa preto puro AMOLED (#000000) com superfícies elevadas de alto contraste.',
      accentColorSection: 'Cor de destaque',
      customColor: 'Cor personalizada',
      customHexAria: 'Código hexadecimal personalizado',
      colorPickerAria: 'Escolher cor de destaque personalizada',
      hexError: 'Use um código hexadecimal de 6 dígitos como #2563EB.',
      weightUnitSection: 'Unidade de peso nos treinos',
      kilograms: 'Quilogramas (kg)',
      pounds: 'Libras (lb)',
      nutritionGoalsSection: 'Metas diárias de nutrição e água',
      caloriesLabel: 'Calorias (kcal)',
      proteinLabel: 'Proteína (g)',
      carbsLabel: 'Carboidratos (g)',
      fatLabel: 'Gorduras (g)',
      waterLabel: 'Meta de água (ml)',
      saveChanges: 'Salvar alterações',
      savingChanges: 'Salvando...',
      signedInAs: 'Conectado como',
      localDeviceMode: 'Armazenamento local',
      signInForCloudSync: 'Entrar com Google',
      signOut: 'Sair',
      accentNames: {
        Cobalt: 'Cobalto',
        Emerald: 'Esmeralda',
        Amber: 'Âmbar',
        Rose: 'Rosa',
        Indigo: 'Índigo',
        Teal: 'Petróleo',
        Crimson: 'Carmesim',
        Slate: 'Ardósia',
      },
      themeModes: {
        light: 'Claro',
        dark: 'AMOLED',
        system: 'Sistema',
      },
    },
    reminders: {
      section: 'Lembretes',
      description: 'Avisos no celular para eventos, prazos e hábitos.',
      enable: 'Ativar lembretes',
      permissionDenied:
        'O Android bloqueou as notificações. Libere em Configurações → Apps → Cadence → Notificações.',
      scheduleFailed: 'Não foi possível agendar os lembretes. Tente desativar e ativar de novo.',
      eventLead: 'Avisar sobre eventos',
      eventLeadOption: (minutes) =>
        minutes === 0 ? 'Na hora' : minutes === 60 ? '1 hora antes' : `${minutes} minutos antes`,
      dailyTime: 'Resumo do dia às',
      dailyHint: 'Tarefas, entregas da faculdade e eventos de dia inteiro.',
      habits: 'Lembrar hábitos pendentes',
      habitTime: 'Hábitos às',
      dailyTitle: (count) => `Hoje: ${count} ${count === 1 ? 'item' : 'itens'}`,
      tomorrowPrefix: 'Amanhã: ',
      andMore: (count) => `e mais ${count}`,
      eventBody: (time, location) => (location ? `Às ${time} · ${location}` : `Às ${time}`),
      habitsTitle: 'Hábitos de hoje',
      channelName: 'Lembretes',
    },
    backup: {
      section: 'Backup',
      description: 'Seus dados ficam só neste aparelho. Guarde uma cópia no Drive ou em outro lugar seguro.',
      exportBtn: 'Fazer backup',
      importBtn: 'Importar backup',
      lastBackup: (date) => `Último backup: ${date}`,
      neverBackedUp: 'Nenhum backup feito ainda.',
      exported: 'Backup criado.',
      cancelled: 'Backup cancelado.',
      exportFailed: 'Não foi possível criar o backup. Tente novamente.',
      invalidFile: 'Este arquivo não é um backup válido do Cadence.',
      confirm: (count, date) =>
        `Backup de ${date} com ${count} ${count === 1 ? 'item' : 'itens'}. Eles serão juntados ao que já existe; nada será apagado, mas itens iguais e as configurações voltam à versão do backup.`,
      skipped: (count) =>
        `${count} ${count === 1 ? 'item danificado será ignorado' : 'itens danificados serão ignorados'}.`,
      confirmBtn: 'Importar',
      imported: (count) => `${count} ${count === 1 ? 'item importado' : 'itens importados'}.`,
    },
    dashboard: {
      greeting: (firstName) => `Visão geral do dia, ${firstName}`,
      quickTask: 'Nova tarefa',
      logWorkout: 'Registrar treino',
      dailyGoalsAria: 'Resumo das metas diárias',
      tasksCompleted: 'Tarefas concluídas',
      habitsCheckedToday: 'Hábitos feitos hoje',
      nutritionTarget: 'Meta nutricional',
      proteinGram: (grams) => `${grams}g proteína`,
      training: 'Treinos',
      workouts7d: (count) => `${count} / 7d`,
      stepsUnit: 'passos',
      todaySchedule: 'Agenda de hoje',
      openCalendar: 'Abrir calendário',
      noEventsToday: 'Nenhum evento marcado para hoje.',
      scheduleEvent: 'Agendar um evento',
      allDay: 'Dia inteiro',
      priorityTasks: 'Tarefas prioritárias',
      viewAllTasks: 'Ver todas',
      noOpenTasks: 'Você não tem tarefas pendentes no momento. Adicione suas prioridades de hoje.',
      addFirstTask: 'Adicionar primeira tarefa',
      markTaskCompleteAria: (title) => `Marcar "${title}" como concluída`,
      prioritySuffix: (priorityLabel) => `Prioridade ${priorityLabel.toLowerCase()}`,
      dailyHabits: 'Hábitos diários',
      manage: 'Gerenciar',
      noHabitsYet: 'Nenhum hábito cadastrado ainda. Crie sua rotina diária e acompanhe sequências aqui.',
      createFirstHabit: 'Criar primeiro hábito',
      toggleHabitAria: (done, name) =>
        `${done ? 'Desmarcar' : 'Marcar'} hábito "${name}" para hoje`,
      streakDays: (days) => `${days}d seguidos`,
      upcomingCollegeWork: 'Entregas da faculdade',
      collegeHub: 'Ir para Faculdade',
      noPendingAssignments:
        'Nenhum trabalho ou projeto pendente. Cadastre suas matérias e próximas entregas.',
      openCollegeHub: 'Abrir Faculdade',
    },
    calendar: {
      title: 'Calendário',
      subtitle: 'Sua agenda integrada com categorias de cor e prazos da faculdade.',
      newEvent: 'Novo evento',
      allCategories: 'Todas',
      categoryFilterAria: 'Filtrar eventos por categoria',
      categoryLabel: 'Categoria',
      prevMonthAria: 'Mês anterior',
      nextMonthAria: 'Próximo mês',
      showCollegeDeadlines: 'Mostrar prazos da faculdade',
      today: 'Hoje',
      weekdays: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
      cellAria: (iso, eventCount, deadlineCount) =>
        `${iso}, ${eventCount} eventos na agenda, ${deadlineCount} prazos da faculdade`,
      duePrefix: 'Entrega:',
      moreCount: (count) => `+${count} mais`,
      daySummary: (eventsCount, deadlinesCount) =>
        `${eventsCount} ${eventsCount === 1 ? 'evento' : 'eventos'} · ${deadlinesCount} ${deadlinesCount === 1 ? 'prazo' : 'prazos'}`,
      addEventOnDateAria: (iso) => `Adicionar evento em ${iso}`,
      editEventTitle: 'Editar evento',
      newEventTitle: 'Novo evento',
      titlePlaceholder: 'Aula de Cálculo, treino na academia...',
      allDayEvent: 'Dia inteiro',
      startTime: 'Início',
      endTime: 'Término',
      locationOptional: 'Local (opcional)',
      locationPlaceholder: 'Sala 204, Academia do campus...',
      saveChanges: 'Salvar alterações',
      addEventBtn: 'Adicionar evento',
      errTitleRequired: 'Informe um título para o evento.',
      errDateRequired: 'Escolha uma data.',
      errEndBeforeStart: 'O horário de término deve ser após o início.',
      errSaveFailed: 'Não foi possível salvar o evento.',
      emptyDay: 'Nenhum evento ou prazo nesta data.',
      editEventAria: (summary) => `Editar "${summary}"`,
      deleteEventAria: (summary) => `Excluir "${summary}"`,
      collegeDeadlinesOnDate: 'Prazos da faculdade nesta data',
      confirmDeleteTitle: 'Excluir evento?',
      confirmDeleteDesc: 'Este evento será removido permanentemente do seu calendário.',
      detailEvent: (summary) => `Evento: ${summary}`,
      detailTime: (dateIso, timeLabel) => `Horário: ${dateIso} · ${timeLabel}`,
      confirmDeleteBtn: 'Excluir evento',
    },
    tasks: {
      title: 'Gerenciador de Tarefas',
      subtitle: (openCount, completedCount) =>
        `${openCount} ${openCount === 1 ? 'pendente' : 'pendentes'} · ${completedCount} ${completedCount === 1 ? 'concluída' : 'concluídas'}`,
      statusTabs: { all: 'Todas', active: 'Pendentes', completed: 'Concluídas' },
      taskTitleLabel: 'Título da tarefa',
      taskTitlePlaceholder: 'Terminar lista de Álgebra Linear, arrumar mochila da academia...',
      categoryLabel: 'Categoria',
      priorityLabel: 'Prioridade',
      dueDateLabel: 'Prazo',
      notesPlaceholder: 'Links, páginas do capítulo ou contexto extra...',
      adding: 'Adicionando...',
      addTask: 'Adicionar tarefa',
      errTitleRequired: 'O título da tarefa é obrigatório.',
      searchAria: 'Buscar tarefas',
      searchPlaceholder: 'Buscar tarefas...',
      emptyNoneTitle: 'Nenhuma tarefa adicionada ainda',
      emptyFilteredTitle: 'Nenhuma tarefa encontrada nos filtros atuais',
      emptyNoneDesc: 'Use o formulário acima para registrar sua primeira tarefa.',
      emptyFilteredDesc: 'Tente limpar a busca ou trocar a categoria.',
      toggleTaskAria: (completed, title) =>
        `${completed ? 'Reabrir' : 'Concluir'} tarefa "${title}"`,
      deleteTaskAria: (title) => `Excluir tarefa "${title}"`,
    },
    habits: {
      title: 'Rastreador de Hábitos',
      subtitle: (doneToday, total) =>
        `${doneToday} de ${total} feitos hoje · Grade de consistência de 7 dias`,
      newHabitLabel: 'Novo hábito',
      newHabitPlaceholder: 'Beber 3L de água, 45 min de estudo focado, alongamento matinal...',
      categoryLabel: 'Categoria',
      weeklyGoalLabel: 'Meta semanal',
      daysPerWeekOption: (days) => `${days} ${days === 1 ? 'dia' : 'dias'} / sem`,
      addHabit: 'Adicionar hábito',
      errNameRequired: 'O nome do hábito é obrigatório.',
      emptyTitle: 'Nenhum hábito acompanhado ainda',
      emptyDesc: 'Adicione um hábito acima para acompanhar sequências diárias e consistência semanal.',
      colHabit: 'Hábito',
      colStreak: 'Sequência',
      colGoal7d: 'Meta 7d',
      bestStreak: (days) => `Recorde: ${days}d`,
      toggleDateAria: (checked, name, iso) =>
        `${checked ? 'Desmarcar' : 'Marcar'} "${name}" em ${iso}`,
      deleteHabitAria: (name) => `Excluir hábito "${name}"`,
    },
    fitness: {
      title: 'Treino, Coach de IA e Nutrição',
      subtitle:
        'Crie treinos personalizados com IA, use cronômetros de sessão, sincronize com o Google Saúde e registre seus macros.',
      tabsAria: 'Seções de treino e nutrição',
      tabWorkouts: 'Treinos e IA',
      tabHealthSync: 'Google Saúde',
      tabNutrition: 'Nutrição',
      activeSessionTimer: 'Cronômetro da sessão',
      pauseTimerAria: 'Pausar cronômetro do treino',
      startTimerAria: 'Iniciar cronômetro do treino',
      resetTimerAria: 'Zerar cronômetro do treino',
      pause: 'Pausar',
      start: 'Iniciar',
      restCountdown: 'Descanso:',
      ready: 'Pronto',
      clear: 'Limpar',
      aiBuilderAria: 'Gerador de treino personalizado com IA',
      aiBuilderTitle: 'Gerador de Treino com IA',
      aiBuilderHint: 'Feito sob medida para o que você quer treinar agora',
      aiPromptLabel: 'O que você quer treinar agora?',
      aiPromptPlaceholder:
        'Ex.: Hipertrofia de peitoral superior e ombro lateral, seguro para os ombros, finalizar com 10 min de abdômen...',
      aiQuickPrompts: [
        'Hipertrofia de peitoral superior e deltoide lateral',
        'Costas (espessura) e bíceps',
        'Força de quadríceps, glúteos e abdômen',
        'Condicionamento de 25 min e abdômen',
        'Corpo inteiro com halteres',
      ],
      durationLabel: 'Duração',
      equipmentLabel: 'Equipamento',
      intensityLabel: 'Intensidade',
      equipmentOptions: {
        'Full Gym': 'Academia completa',
        'Dumbbells Only': 'Apenas halteres',
        'Home / Bodyweight': 'Casa / peso corporal',
        'Kettlebells & Bands': 'Kettlebells e elásticos',
      },
      intensityOptions: {
        Recovery: 'Recuperação',
        Moderate: 'Moderada',
        High: 'Alta',
      },
      aiFooterHint: 'Gera exercícios, séries, repetições, aquecimento e estimativa de calorias.',
      buildingWorkout: 'Montando treino...',
      generateWorkout: 'Gerar treino',
      aiPromptTooShort: 'Conte ao coach de IA quais músculos ou objetivo você quer treinar agora.',
      aiGenerateError: 'Não foi possível gerar o treino personalizado.',
      aiSaveError: 'Falha ao salvar o treino gerado.',
      exercisesCount: (count) => `${count} ${count === 1 ? 'exercício' : 'exercícios'}`,
      loadIntoSession: 'Carregar no registro',
      saveWorkout: 'Salvar treino',
      warmupPrefix: 'Aquecimento:',
      bodyweightShort: 'Peso corporal',
      logSessionTitle: 'Registrar sessão de treino',
      loadSplitLabel: 'Modelo:',
      splitLabels: {
        Push: 'Empurrar',
        Pull: 'Puxar',
        Legs: 'Pernas',
      },
      routineTemplates: {
        Push: {
          title: 'Treino de Empurrar (Peito, Ombros, Tríceps)',
          exercises: [
            { name: 'Supino reto com barra', muscleGroup: 'Peito', sets: 4, reps: 8, weight: 70 },
            { name: 'Supino inclinado com halteres', muscleGroup: 'Peito', sets: 3, reps: 10, weight: 24 },
            { name: 'Desenvolvimento militar', muscleGroup: 'Ombros', sets: 3, reps: 8, weight: 40 },
            { name: 'Tríceps corda na polia', muscleGroup: 'Tríceps', sets: 3, reps: 12, weight: 25 },
          ],
        },
        Pull: {
          title: 'Treino de Puxar (Costas e Bíceps)',
          exercises: [
            { name: 'Barra fixa', muscleGroup: 'Costas', sets: 4, reps: 8, weight: 0 },
            { name: 'Remada curvada com barra', muscleGroup: 'Costas', sets: 4, reps: 8, weight: 65 },
            { name: 'Face pull na polia', muscleGroup: 'Posterior de ombro', sets: 3, reps: 15, weight: 18 },
            { name: 'Rosca inclinada com halteres', muscleGroup: 'Bíceps', sets: 3, reps: 12, weight: 14 },
          ],
        },
        Legs: {
          title: 'Treino de Pernas (Quadríceps, Posteriores, Panturrilha)',
          exercises: [
            { name: 'Agachamento livre', muscleGroup: 'Quadríceps', sets: 4, reps: 6, weight: 90 },
            { name: 'Stiff / Terra romeno', muscleGroup: 'Posteriores', sets: 3, reps: 8, weight: 80 },
            { name: 'Agachamento búlgaro', muscleGroup: 'Quadríceps', sets: 3, reps: 10, weight: 20 },
            { name: 'Panturrilha em pé', muscleGroup: 'Panturrilha', sets: 4, reps: 15, weight: 50 },
          ],
        },
      },
      sessionTitleLabel: 'Nome do treino',
      sessionTitlePlaceholder: 'Hipertrofia de superiores, Corrida 5 km...',
      durationMinLabel: 'Duração (min)',
      addExerciseSetsLabel: 'Adicionar séries de exercício',
      exerciseLabel: 'Exercício',
      exercisePlaceholder: 'Supino reto',
      muscleLabel: 'Músculo',
      defaultMuscle: 'Peito',
      setsLabel: 'Séries',
      repsLabel: 'Reps',
      loadLabel: (unit) => `Carga (${unit})`,
      addExerciseBtn: 'Adicionar exercício',
      sessionVolume: (vol, unit) => `Volume da sessão: ${vol} ${unit}`,
      exerciseRowVol: (vol, unit) => `Vol ${vol} ${unit}`,
      exerciseRow1rm: (orm, unit) => `1RM est. ${orm} ${unit}`,
      removeExerciseAria: (name) => `Remover ${name}`,
      estCaloriesLabel: 'Calorias gastas (est.)',
      sessionNotesLabel: 'Notas da sessão',
      sessionNotesPlaceholder: 'Nível de energia, RPE, ajustes de execução...',
      errExerciseNameRequired: 'Informe o nome de um exercício para adicionar à sessão.',
      errWorkoutTitleRequired: 'O nome do treino é obrigatório.',
      personalRecordsTitle: 'Recordes pessoais (1RM est.)',
      personalRecordsEmpty:
        'Registre exercícios com carga para calcular automaticamente seu 1RM estimado.',
      bestSetPrefix: 'Melhor série:',
      recentSessionsTitle: (count) => `Sessões recentes (${count})`,
      syncToGoogleHealthLink: 'Sincronizar com Google Saúde',
      recentSessionsEmpty:
        'Nenhum treino registrado ainda. Gere um treino com IA ou registre uma sessão ao lado.',
      syncedBadge: 'Sincronizado',
      syncWorkoutAria: (title) => `Sincronizar "${title}" com o Google Saúde`,
      syncWorkoutTitle: 'Sincronizar com Google Saúde (.tcx)',
      deleteWorkoutAria: (title) => `Excluir treino "${title}"`,
      sessionExerciseSummary: (count, vol, unit) =>
        `${count} ${count === 1 ? 'exercício' : 'exercícios'} · Volume total ${vol} ${unit}`,
      healthSyncHeading: 'Enviar treinos do Cadence para o Google Saúde / Health Connect',
      healthSyncIntro1:
        'Envie os treinos criados ou registrados no Cadence para o app Google Saúde / Health Connect no Android como arquivos ',
      healthSyncIntroTcx: '.tcx de atividade',
      healthSyncIntro2: ' (compatíveis com Health Sync, Strava e conectores do Health Connect) ou registros ',
      healthSyncIntroJson: 'JSON ExerciseSession do Health Connect',
      healthSyncIntro3: '.',
      noWorkoutsReady: 'Nenhum treino pronto para sincronizar ainda',
      allWorkoutsExported: 'Todos os treinos registrados foram exportados',
      workoutsReadyToSync: (count) =>
        `${count} ${count === 1 ? 'treino pronto' : 'treinos prontos'} para sincronizar`,
      syncedSummary: (syncedCount, totalCount) =>
        `${syncedCount} ${syncedCount === 1 ? 'sincronizado' : 'sincronizados'} · ${totalCount} no total no Cadence`,
      syncUnsyncedBtn: (count) => `Sincronizar pendentes (${count}) .tcx`,
      exportAllTcxBtn: 'Exportar todos .tcx',
      healthConnectJsonBtn: 'JSON Health Connect',
      healthSyncEmptyDesc:
        'Registre uma sessão ou gere um treino com IA primeiro e depois sincronize com o Google Saúde por aqui.',
      buildWorkoutBtn: 'Montar um treino',
      exportedOn: (date) => `Exportado em ${date}`,
      syncTcxBtn: 'Enviar .tcx',
      jsonBtn: 'JSON',
      copyJsonAria: (title) => `Copiar JSON do Health Connect para ${title}`,
      previewJsonAria: (title) => `Visualizar JSON do Health Connect para ${title}`,
      savedReadyToSyncNotice: (title) =>
        `"${title}" salvo — pronto para sincronizar com o Google Saúde.`,
      exportedTcxNotice: (count, filename) =>
        `${count} ${count === 1 ? 'treino exportado' : 'treinos exportados'} em ${filename} para o Google Saúde / Health Connect.`,
      exportedJsonNotice: (count, filename) =>
        `${count} ${count === 1 ? 'registro ExerciseSession exportado' : 'registros ExerciseSession exportados'} em ${filename}.`,
      sharedToDeviceNotice: (title) =>
        `"${title}" compartilhado com o aplicativo de saúde do seu dispositivo.`,
      exportCancelledNotice: 'Exportação cancelada — nada foi marcado como sincronizado.',
      exportFailedNotice: 'Não foi possível exportar o arquivo. Tente novamente.',
      shareWorkoutText: (title, durationMin) =>
        `Sincronizar ${title} (${durationMin} min) no Google Saúde / Health Connect`,
      clipboardUnavailableNotice:
        'Área de transferência indisponível — use o botão de download JSON.',
      howToSyncTitle: 'Como enviar os treinos do Cadence para o Google Saúde / Health Connect:',
      howToStep1Prefix: 'Toque em ',
      howToStep1Bold1: 'Enviar .tcx',
      howToStep1Mid: ' em qualquer treino (ou em ',
      howToStep1Bold2: 'Sincronizar pendentes .tcx',
      howToStep1Suffix:
        ' acima) para compartilhar ou baixar o arquivo padrão Training Center XML com duração, calorias e séries.',
      howToStep2Prefix: 'No Android, escolha ',
      howToStep2Bold1: 'Health Sync',
      howToStep2Mid1: ', ',
      howToStep2Bold2: 'Strava',
      howToStep2Mid2: ' ou seu importador compatível com o Health Connect no menu de compartilhamento (com ',
      howToStep2Bold3: 'Gravar no Health Connect',
      howToStep2Suffix: ' ativado em Configurações do Android → Conexão Saúde).',
      howToStep3Prefix: 'Para automação direta no Android ou uso técnico, use ',
      howToStep3Bold: 'JSON Health Connect',
      howToStep3Mid: ' para exportar os registros exatos ',
      howToStep3And: ' e ',
      howToStep3Suffix: '.',
      exerciseTypeLabels: {
        EXERCISE_TYPE_STRENGTH_TRAINING: 'Treino de força',
        EXERCISE_TYPE_RUNNING: 'Corrida',
        EXERCISE_TYPE_BIKING: 'Ciclismo',
        EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING: 'HIIT',
        EXERCISE_TYPE_YOGA: 'Yoga',
        EXERCISE_TYPE_WALKING: 'Caminhada',
        EXERCISE_TYPE_SWIMMING_POOL: 'Natação',
        EXERCISE_TYPE_CALISTHENICS: 'Calistenia',
        EXERCISE_TYPE_OTHER_WORKOUT: 'Outro treino',
      },
      dailyVitalsTitle: 'Resumo diário de saúde',
      stepsLabel: 'Passos',
      activeKcalLabel: 'Calorias ativas',
      sleepHoursLabel: 'Sono (horas)',
      restingHrLabel: 'FC em repouso (bpm)',
      saveDailyVitalsBtn: 'Salvar dados diários',
      viewingDateLabel: 'Data visualizada',
      calories: 'Calorias',
      protein: 'Proteína',
      carbs: 'Carboidratos',
      fat: 'Gorduras',
      macroOver: (amount, unit) => `${amount}${unit} acima`,
      macroLeft: (amount, unit) => `faltam ${amount}${unit}`,
      mealOrFoodLabel: 'Refeição ou alimento',
      mealOrFoodPlaceholder: 'Frango grelhado com arroz, Shake de whey...',
      mealLabel: 'Refeição',
      kcalShort: 'kcal',
      proteinShort: 'Prot (g)',
      carbsShort: 'Carbo',
      fatShort: 'Gord',
      logMealBtn: 'Registrar',
      errMealNameRequired: 'O nome da refeição é obrigatório.',
      noMealsLogged: (date) =>
        `Nenhuma refeição registrada em ${date}. Use o formulário acima para acompanhar seus macros.`,
      colMeal: 'Refeição',
      colType: 'Tipo',
      deleteMealAria: (name) => `Excluir refeição "${name}"`,
    },
    studio: {
      title: 'Estúdio de Ideias e Design',
      subtitle:
        'Guarde ideias de produto, conceitos de interface, paletas de cores e rascunhos rápidos.',
      titlePlaceholder: 'Grade minimalista de portfólio, microinteração de menu, ideia de app...',
      notesLabel: 'Anotações, referências ou direção de design',
      notesPlaceholder: 'Escreva pensamentos soltos, combinações tipográficas, links, specs de layout...',
      paletteSwatchLabel: 'Cor da paleta:',
      addSwatchBtn: 'Adicionar cor',
      hideSketchPad: 'Ocultar rascunho',
      attachQuickSketch: 'Anexar rascunho',
      saveEntry: 'Salvar item',
      removeSwatchAria: (hex) => `Remover cor ${hex}`,
      setBrushColorAria: (hex) => `Definir cor do pincel como ${hex}`,
      brushWidthAria: 'Espessura do pincel',
      brushFine: 'Fino',
      brushMedium: 'Médio',
      brushBold: 'Grosso',
      undoAria: 'Desfazer último traço',
      undo: 'Desfazer',
      clearAria: 'Limpar rascunho',
      clear: 'Limpar',
      errTitleRequired: 'Dê um título para sua ideia ou rascunho de design.',
      searchAria: 'Buscar ideias e designs',
      searchPlaceholder: 'Buscar ideias, notas, designs...',
      emptySpaceTitle: 'Seu espaço criativo está vazio',
      emptyFilteredTitle: 'Nenhum item encontrado',
      emptySpaceDesc: 'Registre uma ideia, salve paletas de cores ou desenhe um rascunho acima.',
      emptyFilteredDesc: 'Tente outro filtro ou termo de busca.',
      pinnedBadge: 'Fixado',
      togglePinAria: (pinned, title) => `${pinned ? 'Desafixar' : 'Fixar'} "${title}"`,
      deleteIdeaAria: (title) => `Excluir ideia "${title}"`,
      sketchAria: (title) => `Rascunho de ${title}`,
      copyColorAria: (hex) => `Copiar cor ${hex}`,
      copied: 'Copiado',
    },
    college: {
      title: 'Central da Faculdade',
      subtitle: (coursesCount, pendingWorks, notesCount) =>
        `${coursesCount} ${coursesCount === 1 ? 'matéria' : 'matérias'} · ${pendingWorks} ${pendingWorks === 1 ? 'trabalho pendente' : 'trabalhos pendentes'} · ${notesCount} ${notesCount === 1 ? 'anotação' : 'anotações'}`,
      tabsAria: 'Seções da faculdade',
      tabAssignments: 'Trabalhos e Projetos',
      tabNotes: 'Anotações de Aula',
      tabCourses: 'Matérias',
      allCourses: 'Todas as matérias',
      emptyCoursePromptTitle: 'Cadastre sua primeira matéria para organizar trabalhos e projetos',
      emptyCoursePromptDesc:
        'Cada trabalho fica vinculado a uma matéria para manter seus prazos e pesos organizados.',
      addCourseBtn: 'Adicionar matéria',
      workTitleLabel: 'Título do trabalho ou projeto',
      workTitlePlaceholder: 'Projeto de Grafos, Relatório de Laboratório...',
      courseLabel: 'Matéria',
      dueDateLabel: 'Entrega',
      weightPctShort: 'Peso %',
      submissionNoteLabel: 'Portal de envio ou checklist (opcional)',
      submissionNotePlaceholder: 'Enviar PDF + link do GitHub no portal antes das 23h59...',
      addWorkBtn: 'Adicionar trabalho',
      errAddCourseFirst: 'Cadastre uma matéria primeiro na aba Matérias antes de criar um trabalho.',
      errWorkTitleRequired: 'O título do trabalho ou projeto é obrigatório.',
      emptyAssignments: 'Nenhum trabalho ou projeto cadastrado ainda.',
      weightSuffix: (pct) => `peso ${pct}%`,
      markStatusBtn: (nextStatusLabel) => `Marcar: ${nextStatusLabel}`,
      lockedTitle: 'Registro enviado está bloqueado',
      lockedLabel: 'Bloqueado',
      deleteAssignmentAria: (title) => `Excluir trabalho "${title}"`,
      newClassNoteTitle: 'Nova anotação de aula',
      lectureTitleLabel: 'Título da aula',
      lectureTitlePlaceholder: 'Semana 6 — Programação Dinâmica e Memoização',
      generalStudy: 'Estudo geral',
      lectureDateLabel: 'Data da aula',
      keyTopicsLabel: 'Tópicos-chave (separados por vírgula)',
      keyTopicsPlaceholder: 'Recorrência, Mochila, Complexidade',
      noteContentPlaceholder:
        'Registre fórmulas, definições, dicas para prova e dúvidas para tirar em aula...',
      errNoteTitleRequired: 'O título da anotação de aula é obrigatório.',
      saveClassNoteBtn: 'Salvar anotação',
      searchNotesAria: 'Buscar anotações de aula',
      searchNotesPlaceholder: 'Buscar anotações por título, tópico ou palavra-chave...',
      emptyNotes: 'Nenhuma anotação encontrada. Salve seus resumos de aula usando o editor ao lado.',
      deleteNoteAria: (title) => `Excluir anotação "${title}"`,
      topicsPrefix: 'Tópicos:',
      courseCodeLabel: 'Código',
      courseCodePlaceholder: 'CC 301',
      courseTitleLabel: 'Nome da matéria',
      courseTitlePlaceholder: 'Estruturas de Dados e Algoritmos',
      professorLabel: 'Professor(a)',
      professorPlaceholder: 'Prof. Silva',
      scheduleRoomLabel: 'Horário e sala',
      scheduleRoomPlaceholder: 'Seg / Qua 10h00 · Lab 3',
      creditsLabel: 'Créditos',
      semesterLabel: 'Semestre',
      errCourseRequired: 'O código e o nome da matéria são obrigatórios.',
      emptyCourses: 'Nenhuma matéria cadastrada ainda. Adicione as disciplinas do semestre acima.',
      creditsCount: (credits) => `${credits} ${credits === 1 ? 'crédito' : 'créditos'}`,
      deleteCourseAria: (code) => `Excluir matéria "${code}"`,
      instructorPrefix: 'Professor(a):',
      schedulePrefix: 'Horário:',
      termPrefix: 'Semestre:',
      pendingWorksCount: (count) =>
        `${count} ${count === 1 ? 'trabalho pendente' : 'trabalhos pendentes'}`,
      notesCountLabel: (count) => `${count} ${count === 1 ? 'anotação' : 'anotações'}`,
      confirmSubmitTitle: 'Marcar trabalho como enviado?',
      confirmSubmitDesc:
        'Depois de marcado como enviado, este registro fica bloqueado para preservar seu histórico de entregas. Você ainda pode excluí-lo depois, se precisar.',
      detailWork: (title) => `Trabalho: ${title}`,
      detailDueWeight: (dueDate, weightPct) => `Entrega: ${dueDate} · peso ${weightPct}%`,
      confirmSubmitBtn: 'Confirmar envio',
    },
    enums: {
      calendarCategory: {
        Personal: 'Pessoal',
        College: 'Faculdade',
        Fitness: 'Treino',
        Work: 'Trabalho',
        Other: 'Outro',
      },
      taskCategory: {
        Personal: 'Pessoal',
        Work: 'Trabalho',
        College: 'Faculdade',
        Fitness: 'Treino',
        Design: 'Design',
      },
      taskPriority: {
        low: 'Baixa',
        medium: 'Média',
        high: 'Alta',
      },
      habitCategory: {
        Health: 'Saúde',
        Study: 'Estudo',
        Focus: 'Foco',
        Routine: 'Rotina',
      },
      mealType: {
        Breakfast: 'Café da manhã',
        Lunch: 'Almoço',
        Dinner: 'Jantar',
        Snack: 'Lanche',
      },
      ideaKind: {
        Idea: 'Ideia',
        Design: 'Design',
        Sketch: 'Rascunho',
        Palette: 'Paleta',
        Reference: 'Referência',
      },
      assignmentKind: {
        Assignment: 'Trabalho',
        Project: 'Projeto',
        Exam: 'Prova',
        Lab: 'Laboratório',
        Presentation: 'Apresentação',
      },
      assignmentStatus: {
        not_started: 'Não iniciado',
        in_progress: 'Em andamento',
        ready_to_send: 'Pronto para enviar',
        submitted: 'Enviado',
      },
    },
  },
  en: {
    common: {
      loadingApp: 'Loading Cadence...',
      workspace: 'Workspace',
      cancel: 'Cancel',
      working: 'Working...',
      saving: 'Saving...',
      closeDialog: 'Close confirmation dialog',
      all: 'All',
      actions: 'Actions',
      date: 'Date',
      title: 'Title',
      type: 'Type',
      notes: 'Notes',
      notesOptional: 'Notes (optional)',
      light: 'Light',
      amoled: 'AMOLED',
      system: 'System',
      lightMode: 'Light mode',
      amoledDarkMode: 'AMOLED dark mode',
      switchToLight: 'Switch to light mode',
      switchToDark: 'Switch to dark mode',
      switchToAmoled: 'Switch to AMOLED dark mode',
      language: 'Language',
      portugueseBr: 'Português (BR)',
      english: 'English',
      switchLanguageAria: 'Change application language',
      deviceStorageSession: 'Saved on this device',
      plannerUser: 'Planner User',
      thereFallback: 'there',
      errorHeading: 'Something went wrong',
      errorFallback: 'An unexpected error occurred.',
      reloadApp: 'Reload Cadence',
    },
    nav: {
      dashboard: 'Dashboard',
      calendar: 'Calendar',
      tasks: 'Tasks',
      habits: 'Habits',
      fitness: 'Gym & Nutrition',
      studio: 'Ideas Studio',
      college: 'College Hub',
    },
    shell: {
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      closeBackdrop: 'Close mobile menu backdrop',
      mobileNav: 'Mobile navigation',
      primaryNav: 'Primary navigation',
      openAppearance: 'Open appearance and settings',
      appearance: 'Appearance',
      themeAndGoals: 'Theme & Goals',
      storageFull:
        'Device storage is full and your last change was not saved. Free up space or delete old items.',
      saveFailed: 'Your last change could not be saved. Please try again.',
      dismissNotice: 'Dismiss notice',
      popupBlocked:
        'Pop-ups were blocked by your browser. Please allow pop-ups for this site and try again.',
      signInFailed: 'Unable to complete Google sign-in. Try again or continue on this device.',
      signInCancelled: 'Sign-in was cancelled. Sign in with Google or continue on this device.',
    },
    landing: {
      eyebrow: 'Personal Planner & College Workspace',
      headline: 'One calm workspace for your schedule, study, training, and ideas.',
      subtitle:
        'Manage your built-in calendar, tasks, habits, AI workouts, nutrition, design dumps, and college coursework in one place — synced in the cloud or saved right on this device.',
      signInWithGoogle: 'Sign in with Google',
      connectingToGoogle: 'Connecting to Google...',
      continueOnDevice: 'Continue on this device',
      privacyNote:
        'The calendar works 100% on its own with no Google Calendar dependency. Sign in with Google for optional cloud sync, or start right away on this device.',
      accentColorPreviewAria: 'Accent color preview',
      setAccentAria: (name) => `Set accent color to ${name}`,
      unlocksHeading: 'Everything included in Cadence',
      unlocksSubtitle:
        'Every module stays organized under one roof with custom accent colors and AMOLED dark mode.',
      capabilities: {
        calendar: {
          title: 'Built-in Calendar',
          description:
            'Create, edit, and filter events with color categories in your standalone schedule, plus optional college deadline overlays.',
        },
        tasks: {
          title: 'Tasks & Daily Goals',
          description:
            'Prioritize work, personal errands, and college tasks with an uncluttered daily overview.',
        },
        habits: {
          title: 'Habit Streaks',
          description:
            'Track recurring daily habits across a rolling 7-day cadence with live streak metrics.',
        },
        fitness: {
          title: 'AI Workouts, Google Health & Nutrition',
          description:
            'Generate custom AI workouts on demand, sync sessions to Google Health / Health Connect, and log daily macros.',
        },
        studio: {
          title: 'Ideas & Design Studio',
          description:
            'Capture concepts, color palettes, and quick vector sketches whenever inspiration strikes.',
        },
        college: {
          title: 'College Hub',
          description:
            'Organize classes, lecture notes, and works or projects waiting to be submitted.',
        },
      },
    },
    appearance: {
      dialogTitle: 'Settings',
      closeAria: 'Close appearance settings',
      languageSection: 'Language',
      languageHint: 'Translates the full interface, dates, and AI-generated workouts.',
      themeModeSection: 'Theme mode',
      amoledHint:
        'Dark mode uses true AMOLED black (#000000) with crisp elevated surfaces.',
      accentColorSection: 'Accent color',
      customColor: 'Custom color',
      customHexAria: 'Custom hex color',
      colorPickerAria: 'Pick custom accent color',
      hexError: 'Use a 6-digit hex code like #2563EB.',
      weightUnitSection: 'Workout weight unit',
      kilograms: 'Kilograms (kg)',
      pounds: 'Pounds (lb)',
      nutritionGoalsSection: 'Daily nutrition & water goals',
      caloriesLabel: 'Calories (kcal)',
      proteinLabel: 'Protein (g)',
      carbsLabel: 'Carbs (g)',
      fatLabel: 'Fat (g)',
      waterLabel: 'Water target (ml)',
      saveChanges: 'Save Changes',
      savingChanges: 'Saving...',
      signedInAs: 'Signed in as',
      localDeviceMode: 'Local device mode',
      signInForCloudSync: 'Sign in with Google',
      signOut: 'Sign out',
      accentNames: {
        Cobalt: 'Cobalt',
        Emerald: 'Emerald',
        Amber: 'Amber',
        Rose: 'Rose',
        Indigo: 'Indigo',
        Teal: 'Teal',
        Crimson: 'Crimson',
        Slate: 'Slate',
      },
      themeModes: {
        light: 'Light',
        dark: 'AMOLED',
        system: 'System',
      },
    },
    reminders: {
      section: 'Reminders',
      description: 'Phone notifications for events, deadlines, and habits.',
      enable: 'Turn on reminders',
      permissionDenied:
        'Android blocked notifications. Allow them in Settings → Apps → Cadence → Notifications.',
      scheduleFailed: 'Reminders could not be scheduled. Try turning them off and on again.',
      eventLead: 'Event reminder',
      eventLeadOption: (minutes) =>
        minutes === 0 ? 'When it starts' : minutes === 60 ? '1 hour before' : `${minutes} minutes before`,
      dailyTime: 'Daily summary at',
      dailyHint: 'Tasks, college deadlines, and all-day events.',
      habits: 'Remind me of pending habits',
      habitTime: 'Habits at',
      dailyTitle: (count) => `Today: ${count} ${count === 1 ? 'item' : 'items'}`,
      tomorrowPrefix: 'Tomorrow: ',
      andMore: (count) => `and ${count} more`,
      eventBody: (time, location) => (location ? `At ${time} · ${location}` : `At ${time}`),
      habitsTitle: "Today's habits",
      channelName: 'Reminders',
    },
    backup: {
      section: 'Backup',
      description: 'Your data lives only on this device. Keep a copy in Drive or another safe place.',
      exportBtn: 'Back up',
      importBtn: 'Import backup',
      lastBackup: (date) => `Last backup: ${date}`,
      neverBackedUp: 'No backup yet.',
      exported: 'Backup created.',
      cancelled: 'Backup cancelled.',
      exportFailed: 'The backup could not be created. Please try again.',
      invalidFile: 'This file is not a valid Cadence backup.',
      confirm: (count, date) =>
        `Backup from ${date} with ${count} ${count === 1 ? 'item' : 'items'}. They will be added to what you already have; nothing is deleted, but matching items and settings return to the backup's version.`,
      skipped: (count) => `${count} damaged ${count === 1 ? 'item' : 'items'} will be skipped.`,
      confirmBtn: 'Import',
      imported: (count) => `${count} ${count === 1 ? 'item' : 'items'} imported.`,
    },
    dashboard: {
      greeting: (firstName) => `Daily overview, ${firstName}`,
      quickTask: 'Quick Task',
      logWorkout: 'Log Workout',
      dailyGoalsAria: 'Daily goals summary',
      tasksCompleted: 'Tasks completed',
      habitsCheckedToday: 'Habits checked today',
      nutritionTarget: 'Nutrition target',
      proteinGram: (grams) => `${grams}g protein`,
      training: 'Training',
      workouts7d: (count) => `${count} / 7d`,
      stepsUnit: 'steps',
      todaySchedule: "Today's schedule",
      openCalendar: 'Open calendar',
      noEventsToday: 'No events scheduled for today.',
      scheduleEvent: 'Schedule an event',
      allDay: 'All day',
      priorityTasks: 'Priority tasks',
      viewAllTasks: 'View all tasks',
      noOpenTasks: 'You have no open tasks right now. Add your top priorities for today.',
      addFirstTask: 'Add first task',
      markTaskCompleteAria: (title) => `Mark "${title}" as completed`,
      prioritySuffix: (priorityLabel) => `${priorityLabel} priority`,
      dailyHabits: 'Daily habits',
      manage: 'Manage',
      noHabitsYet: 'No habits tracked yet. Build daily routines and track streaks here.',
      createFirstHabit: 'Create your first habit',
      toggleHabitAria: (done, name) => `${done ? 'Uncheck' : 'Check'} habit "${name}" for today`,
      streakDays: (days) => `${days}d streak`,
      upcomingCollegeWork: 'Upcoming college work',
      collegeHub: 'College hub',
      noPendingAssignments:
        'No pending college assignments or projects. Add your courses and upcoming submissions.',
      openCollegeHub: 'Open College Hub',
    },
    calendar: {
      title: 'Calendar',
      subtitle: 'Your built-in schedule with color categories and optional college deadline overlays.',
      newEvent: 'New Event',
      allCategories: 'All',
      categoryFilterAria: 'Filter events by category',
      categoryLabel: 'Category',
      prevMonthAria: 'Previous month',
      nextMonthAria: 'Next month',
      showCollegeDeadlines: 'Show college deadlines',
      today: 'Today',
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      cellAria: (iso, eventCount, deadlineCount) =>
        `${iso}, ${eventCount} calendar events, ${deadlineCount} college deadlines`,
      duePrefix: 'Due:',
      moreCount: (count) => `+${count} more`,
      daySummary: (eventsCount, deadlinesCount) =>
        `${eventsCount} ${eventsCount === 1 ? 'event' : 'events'} · ${deadlinesCount} ${deadlinesCount === 1 ? 'deadline' : 'deadlines'}`,
      addEventOnDateAria: (iso) => `Add event on ${iso}`,
      editEventTitle: 'Edit Event',
      newEventTitle: 'New Event',
      titlePlaceholder: 'Calculus lecture, gym session...',
      allDayEvent: 'All-day event',
      startTime: 'Start',
      endTime: 'End',
      locationOptional: 'Location (optional)',
      locationPlaceholder: 'Room 204, Campus Gym...',
      saveChanges: 'Save Changes',
      addEventBtn: 'Add Event',
      errTitleRequired: 'Please enter an event title.',
      errDateRequired: 'Please choose a date.',
      errEndBeforeStart: 'End time must be after start time.',
      errSaveFailed: 'Unable to save event.',
      emptyDay: 'No events or deadlines on this date.',
      editEventAria: (summary) => `Edit "${summary}"`,
      deleteEventAria: (summary) => `Delete "${summary}"`,
      collegeDeadlinesOnDate: 'College deadlines on this date',
      confirmDeleteTitle: 'Delete event?',
      confirmDeleteDesc: 'This will permanently remove the event from your calendar.',
      detailEvent: (summary) => `Event: ${summary}`,
      detailTime: (dateIso, timeLabel) => `Time: ${dateIso} · ${timeLabel}`,
      confirmDeleteBtn: 'Delete Event',
    },
    tasks: {
      title: 'Task Manager',
      subtitle: (openCount, completedCount) => `${openCount} open · ${completedCount} completed`,
      statusTabs: { all: 'All', active: 'Active', completed: 'Completed' },
      taskTitleLabel: 'Task title',
      taskTitlePlaceholder: 'Finish Linear Algebra problem set, prep gym bag...',
      categoryLabel: 'Category',
      priorityLabel: 'Priority',
      dueDateLabel: 'Due date',
      notesPlaceholder: 'Links, chapter pages, or extra context...',
      adding: 'Adding...',
      addTask: 'Add Task',
      errTitleRequired: 'Task title is required.',
      searchAria: 'Search tasks',
      searchPlaceholder: 'Search tasks...',
      emptyNoneTitle: 'No tasks added yet',
      emptyFilteredTitle: 'No tasks match your current filters',
      emptyNoneDesc: 'Use the form above to capture your first task.',
      emptyFilteredDesc: 'Try clearing the search query or switching categories.',
      toggleTaskAria: (completed, title) =>
        `${completed ? 'Reopen' : 'Complete'} task "${title}"`,
      deleteTaskAria: (title) => `Delete task "${title}"`,
    },
    habits: {
      title: 'Habit Tracker',
      subtitle: (doneToday, total) =>
        `${doneToday} of ${total} completed today · Rolling 7-day consistency grid`,
      newHabitLabel: 'New habit',
      newHabitPlaceholder: 'Drink 3L water, 45m deep study, morning stretch...',
      categoryLabel: 'Category',
      weeklyGoalLabel: 'Weekly goal',
      daysPerWeekOption: (days) => `${days} ${days === 1 ? 'day' : 'days'} / wk`,
      addHabit: 'Add Habit',
      errNameRequired: 'Habit name is required.',
      emptyTitle: 'No habits tracked yet',
      emptyDesc: 'Add a habit above to start tracking daily streaks and weekly consistency.',
      colHabit: 'Habit',
      colStreak: 'Streak',
      colGoal7d: '7d Goal',
      bestStreak: (days) => `Best ${days}d`,
      toggleDateAria: (checked, name, iso) => `${checked ? 'Unmark' : 'Mark'} "${name}" on ${iso}`,
      deleteHabitAria: (name) => `Delete habit "${name}"`,
    },
    fitness: {
      title: 'Gym, AI Coach & Nutrition',
      subtitle:
        'Generate custom AI workouts, run session timers, sync workouts to Google Health, and log macros.',
      tabsAria: 'Fitness and nutrition sections',
      tabWorkouts: 'Workouts & AI',
      tabHealthSync: 'Sync to Google Health',
      tabNutrition: 'Nutrition Log',
      activeSessionTimer: 'Active session timer',
      pauseTimerAria: 'Pause workout timer',
      startTimerAria: 'Start workout timer',
      resetTimerAria: 'Reset workout timer',
      pause: 'Pause',
      start: 'Start',
      restCountdown: 'Rest countdown:',
      ready: 'Ready',
      clear: 'Clear',
      aiBuilderAria: 'AI custom workout builder',
      aiBuilderTitle: 'AI Custom Workout Builder',
      aiBuilderHint: 'Tailored to what you want to train now',
      aiPromptLabel: 'What do you aim to train right now?',
      aiPromptPlaceholder:
        'e.g., Upper chest and lateral delts hypertrophy, shoulder-friendly, finish with 10 min core...',
      aiQuickPrompts: [
        'Upper chest & side delts hypertrophy',
        'Back thickness & biceps pull session',
        'Quads, glutes & core strength',
        '25-min conditioning & core finisher',
        'Full body strength with dumbbells',
      ],
      durationLabel: 'Duration',
      equipmentLabel: 'Equipment',
      intensityLabel: 'Intensity',
      equipmentOptions: {
        'Full Gym': 'Full Gym',
        'Dumbbells Only': 'Dumbbells Only',
        'Home / Bodyweight': 'Home / Bodyweight',
        'Kettlebells & Bands': 'Kettlebells & Bands',
      },
      intensityOptions: {
        Recovery: 'Recovery',
        Moderate: 'Moderate',
        High: 'High',
      },
      aiFooterHint: 'Generates exercises, sets, reps, warmup, and calorie estimate.',
      buildingWorkout: 'Building workout...',
      generateWorkout: 'Generate Workout',
      aiPromptTooShort: 'Tell the AI coach what muscles or goal you want to train right now.',
      aiGenerateError: 'Unable to generate custom workout.',
      aiSaveError: 'Failed to save generated workout.',
      exercisesCount: (count) => `${count} ${count === 1 ? 'exercise' : 'exercises'}`,
      loadIntoSession: 'Load into Session',
      saveWorkout: 'Save Workout',
      warmupPrefix: 'Warmup:',
      bodyweightShort: 'BW',
      logSessionTitle: 'Log workout session',
      loadSplitLabel: 'Load split:',
      splitLabels: {
        Push: 'Push',
        Pull: 'Pull',
        Legs: 'Legs',
      },
      routineTemplates: {
        Push: {
          title: 'Push Day (Chest, Shoulders, Triceps)',
          exercises: [
            { name: 'Barbell Bench Press', muscleGroup: 'Chest', sets: 4, reps: 8, weight: 70 },
            { name: 'Incline Dumbbell Press', muscleGroup: 'Chest', sets: 3, reps: 10, weight: 24 },
            { name: 'Overhead Press', muscleGroup: 'Shoulders', sets: 3, reps: 8, weight: 40 },
            { name: 'Cable Tricep Pushdown', muscleGroup: 'Triceps', sets: 3, reps: 12, weight: 25 },
          ],
        },
        Pull: {
          title: 'Pull Day (Back, Biceps)',
          exercises: [
            { name: 'Pull-Ups', muscleGroup: 'Back', sets: 4, reps: 8, weight: 0 },
            { name: 'Barbell Row', muscleGroup: 'Back', sets: 4, reps: 8, weight: 65 },
            { name: 'Face Pull', muscleGroup: 'Rear Delts', sets: 3, reps: 15, weight: 18 },
            { name: 'Incline Dumbbell Curl', muscleGroup: 'Biceps', sets: 3, reps: 12, weight: 14 },
          ],
        },
        Legs: {
          title: 'Leg Day (Quads, Hamstrings, Calves)',
          exercises: [
            { name: 'Back Squat', muscleGroup: 'Quads', sets: 4, reps: 6, weight: 90 },
            { name: 'Romanian Deadlift', muscleGroup: 'Hamstrings', sets: 3, reps: 8, weight: 80 },
            { name: 'Bulgarian Split Squat', muscleGroup: 'Quads', sets: 3, reps: 10, weight: 20 },
            { name: 'Standing Calf Raise', muscleGroup: 'Calves', sets: 4, reps: 15, weight: 50 },
          ],
        },
      },
      sessionTitleLabel: 'Session title',
      sessionTitlePlaceholder: 'Upper Body Hypertrophy, 5K Run...',
      durationMinLabel: 'Duration (min)',
      addExerciseSetsLabel: 'Add exercise sets',
      exerciseLabel: 'Exercise',
      exercisePlaceholder: 'Bench Press',
      muscleLabel: 'Muscle',
      defaultMuscle: 'Chest',
      setsLabel: 'Sets',
      repsLabel: 'Reps',
      loadLabel: (unit) => `Load (${unit})`,
      addExerciseBtn: 'Add Exercise',
      sessionVolume: (vol, unit) => `Session volume: ${vol} ${unit}`,
      exerciseRowVol: (vol, unit) => `Vol ${vol} ${unit}`,
      exerciseRow1rm: (orm, unit) => `Est 1RM ${orm} ${unit}`,
      removeExerciseAria: (name) => `Remove ${name}`,
      estCaloriesLabel: 'Est. calories burned',
      sessionNotesLabel: 'Session notes',
      sessionNotesPlaceholder: 'Energy level, RPE, form cues...',
      errExerciseNameRequired: 'Enter an exercise name to add it to your session.',
      errWorkoutTitleRequired: 'Workout title is required.',
      personalRecordsTitle: 'Personal records (Est. 1RM)',
      personalRecordsEmpty:
        'Log weighted exercises to automatically calculate your estimated 1-rep max records.',
      bestSetPrefix: 'Best set:',
      recentSessionsTitle: (count) => `Recent sessions (${count})`,
      syncToGoogleHealthLink: 'Sync to Google Health',
      recentSessionsEmpty:
        'No workouts logged yet. Generate a custom AI workout or log a session on the left.',
      syncedBadge: 'Synced',
      syncWorkoutAria: (title) => `Sync "${title}" to Google Health`,
      syncWorkoutTitle: 'Sync to Google Health (.tcx)',
      deleteWorkoutAria: (title) => `Delete workout "${title}"`,
      sessionExerciseSummary: (count, vol, unit) =>
        `${count} ${count === 1 ? 'exercise' : 'exercises'} · Total volume ${vol} ${unit}`,
      healthSyncHeading: 'Sync Planner Workouts to Google Health / Health Connect',
      healthSyncIntro1:
        'Push workouts you build or log in Cadence out to your Android Google Health / Health Connect app as standard ',
      healthSyncIntroTcx: '.tcx activity files',
      healthSyncIntro2: ' (supported by Health Sync, Strava, and Health Connect bridges) or ',
      healthSyncIntroJson: 'Health Connect ExerciseSession JSON',
      healthSyncIntro3: ' records.',
      noWorkoutsReady: 'No planner workouts ready yet',
      allWorkoutsExported: 'All logged workouts exported',
      workoutsReadyToSync: (count) =>
        `${count} workout${count === 1 ? '' : 's'} ready to sync`,
      syncedSummary: (syncedCount, totalCount) =>
        `${syncedCount} synced · ${totalCount} total logged in Cadence`,
      syncUnsyncedBtn: (count) => `Sync Unsynced (${count}) .tcx`,
      exportAllTcxBtn: 'Export All .tcx',
      healthConnectJsonBtn: 'Health Connect JSON',
      healthSyncEmptyDesc:
        'Log a session or generate a custom AI workout first, then sync it to Google Health from here.',
      buildWorkoutBtn: 'Build a Workout',
      exportedOn: (date) => `Exported ${date}`,
      syncTcxBtn: 'Sync .tcx',
      jsonBtn: 'JSON',
      copyJsonAria: (title) => `Copy Health Connect JSON for ${title}`,
      previewJsonAria: (title) => `Preview Health Connect payload for ${title}`,
      savedReadyToSyncNotice: (title) =>
        `Saved "${title}" — ready to sync to Google Health.`,
      exportedTcxNotice: (count, filename) =>
        `Exported ${count} workout${count === 1 ? '' : 's'} as ${filename} for Google Health / Health Connect.`,
      exportedJsonNotice: (count, filename) =>
        `Exported ${count} Health Connect ExerciseSession record${count === 1 ? '' : 's'} to ${filename}.`,
      sharedToDeviceNotice: (title) => `Shared "${title}" to your device health app.`,
      exportCancelledNotice: 'Export cancelled — nothing was marked as synced.',
      exportFailedNotice: 'Could not export the file. Please try again.',
      shareWorkoutText: (title, durationMin) =>
        `Sync ${title} (${durationMin} min) to Google Health / Health Connect`,
      clipboardUnavailableNotice:
        'Clipboard access unavailable — use the JSON download button instead.',
      howToSyncTitle: 'How to send Cadence workouts into Google Health / Health Connect:',
      howToStep1Prefix: 'Tap ',
      howToStep1Bold1: 'Sync .tcx',
      howToStep1Mid: ' on any workout (or ',
      howToStep1Bold2: 'Sync Unsynced .tcx',
      howToStep1Suffix:
        ' above) to share or save a standard Training Center XML file containing duration, calories, and your set breakdown.',
      howToStep2Prefix: 'On Android, pick ',
      howToStep2Bold1: 'Health Sync',
      howToStep2Mid1: ', ',
      howToStep2Bold2: 'Strava',
      howToStep2Mid2: ' or your Health Connect companion importer from the share sheet (with ',
      howToStep2Bold3: 'Write to Health Connect',
      howToStep2Suffix: ' enabled in Android Settings → Health Connect).',
      howToStep3Prefix: 'For direct Android automation or developer sync, use ',
      howToStep3Bold: 'Health Connect JSON',
      howToStep3Mid: ' to export exact ',
      howToStep3And: ' and ',
      howToStep3Suffix: ' records.',
      exerciseTypeLabels: {
        EXERCISE_TYPE_STRENGTH_TRAINING: 'Strength training',
        EXERCISE_TYPE_RUNNING: 'Running',
        EXERCISE_TYPE_BIKING: 'Biking',
        EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING: 'HIIT',
        EXERCISE_TYPE_YOGA: 'Yoga',
        EXERCISE_TYPE_WALKING: 'Walking',
        EXERCISE_TYPE_SWIMMING_POOL: 'Swimming',
        EXERCISE_TYPE_CALISTHENICS: 'Calisthenics',
        EXERCISE_TYPE_OTHER_WORKOUT: 'Other workout',
      },
      dailyVitalsTitle: 'Daily vitals snapshot',
      stepsLabel: 'Steps',
      activeKcalLabel: 'Active kcal',
      sleepHoursLabel: 'Sleep (hours)',
      restingHrLabel: 'Resting HR (bpm)',
      saveDailyVitalsBtn: 'Save Daily Vitals',
      viewingDateLabel: 'Viewing date',
      calories: 'Calories',
      protein: 'Protein',
      carbs: 'Carbs',
      fat: 'Fat',
      macroOver: (amount, unit) => `${amount}${unit} over`,
      macroLeft: (amount, unit) => `${amount}${unit} left`,
      mealOrFoodLabel: 'Meal or food',
      mealOrFoodPlaceholder: 'Grilled Chicken Rice Bowl, Whey Shake...',
      mealLabel: 'Meal',
      kcalShort: 'kcal',
      proteinShort: 'Pro (g)',
      carbsShort: 'Carbs',
      fatShort: 'Fat',
      logMealBtn: 'Log Meal',
      errMealNameRequired: 'Meal name is required.',
      noMealsLogged: (date) =>
        `No meals logged for ${date}. Use the form above to track your intake.`,
      colMeal: 'Meal',
      colType: 'Type',
      deleteMealAria: (name) => `Delete meal "${name}"`,
    },
    studio: {
      title: 'Ideas & Design Studio',
      subtitle: 'Capture product ideas, UI concepts, color palettes, and quick wireframe sketches.',
      titlePlaceholder: 'Minimal portfolio grid, mobile nav micro-interaction, app concept...',
      notesLabel: 'Notes, references, or design direction',
      notesPlaceholder: 'Write raw thoughts, typography pairings, links, layout specs...',
      paletteSwatchLabel: 'Palette swatch:',
      addSwatchBtn: 'Add Swatch',
      hideSketchPad: 'Hide Sketch Pad',
      attachQuickSketch: 'Attach Quick Sketch',
      saveEntry: 'Save Entry',
      removeSwatchAria: (hex) => `Remove swatch ${hex}`,
      setBrushColorAria: (hex) => `Set brush color ${hex}`,
      brushWidthAria: 'Brush width',
      brushFine: 'Fine',
      brushMedium: 'Medium',
      brushBold: 'Bold',
      undoAria: 'Undo last stroke',
      undo: 'Undo',
      clearAria: 'Clear sketch pad',
      clear: 'Clear',
      errTitleRequired: 'Give your idea or design dump a title.',
      searchAria: 'Search ideas and designs',
      searchPlaceholder: 'Search ideas, notes, designs...',
      emptySpaceTitle: 'Your creative space is empty',
      emptyFilteredTitle: 'No matching entries',
      emptySpaceDesc: 'Dump an idea, collect color swatches, or sketch a rough wireframe above.',
      emptyFilteredDesc: 'Try another filter or search term.',
      pinnedBadge: 'Pinned',
      togglePinAria: (pinned, title) => `${pinned ? 'Unpin' : 'Pin'} "${title}"`,
      deleteIdeaAria: (title) => `Delete idea "${title}"`,
      sketchAria: (title) => `Sketch for ${title}`,
      copyColorAria: (hex) => `Copy color ${hex}`,
      copied: 'Copied',
    },
    college: {
      title: 'College Hub',
      subtitle: (coursesCount, pendingWorks, notesCount) =>
        `${coursesCount} ${coursesCount === 1 ? 'course' : 'courses'} · ${pendingWorks} ${pendingWorks === 1 ? 'work' : 'works'} to submit · ${notesCount} class ${notesCount === 1 ? 'note' : 'notes'}`,
      tabsAria: 'College sections',
      tabAssignments: 'Works & Projects',
      tabNotes: 'Class Notes',
      tabCourses: 'Courses',
      allCourses: 'All Courses',
      emptyCoursePromptTitle: 'Add your first college course to organize works and projects',
      emptyCoursePromptDesc:
        'Every assignment links directly to a course so your deadlines and grade weights stay structured.',
      addCourseBtn: 'Add a Course',
      workTitleLabel: 'Work or project title',
      workTitlePlaceholder: 'Graph Traversal Project, Midterm Lab...',
      courseLabel: 'Course',
      dueDateLabel: 'Due date',
      weightPctShort: 'Wt %',
      submissionNoteLabel: 'Submission portal or checklist note (optional)',
      submissionNotePlaceholder: 'Upload PDF + GitHub repo link to Canvas before 23:59...',
      addWorkBtn: 'Add Work',
      errAddCourseFirst: 'Add a course first in the Courses tab before creating an assignment.',
      errWorkTitleRequired: 'Assignment or project title is required.',
      emptyAssignments: 'No works or projects listed yet.',
      weightSuffix: (pct) => `${pct}% weight`,
      markStatusBtn: (nextStatusLabel) => `Mark ${nextStatusLabel}`,
      lockedTitle: 'Submitted record is locked',
      lockedLabel: 'Locked',
      deleteAssignmentAria: (title) => `Delete assignment "${title}"`,
      newClassNoteTitle: 'New class note',
      lectureTitleLabel: 'Lecture title',
      lectureTitlePlaceholder: 'Week 6 — Dynamic Programming & Memoization',
      generalStudy: 'General Study',
      lectureDateLabel: 'Lecture date',
      keyTopicsLabel: 'Key topics (comma separated)',
      keyTopicsPlaceholder: 'Recurrence, Knapsack, Time Complexity',
      noteContentPlaceholder:
        'Capture formulas, definitions, exam hints, and questions to ask in office hours...',
      errNoteTitleRequired: 'Lecture note title is required.',
      saveClassNoteBtn: 'Save Class Note',
      searchNotesAria: 'Search class notes',
      searchNotesPlaceholder: 'Search notes by title, topic, or keyword...',
      emptyNotes: 'No class notes found. Save your lecture takeaways using the editor on the left.',
      deleteNoteAria: (title) => `Delete note "${title}"`,
      topicsPrefix: 'Topics:',
      courseCodeLabel: 'Code',
      courseCodePlaceholder: 'CS 301',
      courseTitleLabel: 'Course title',
      courseTitlePlaceholder: 'Data Structures & Algorithms',
      professorLabel: 'Professor',
      professorPlaceholder: 'Prof. Silva',
      scheduleRoomLabel: 'Schedule & Room',
      scheduleRoomPlaceholder: 'Mon / Wed 10:00 · Lab 3',
      creditsLabel: 'Credits',
      semesterLabel: 'Semester',
      errCourseRequired: 'Course code and title are required.',
      emptyCourses: 'No courses added yet. Add your semester subjects above.',
      creditsCount: (credits) => `${credits} ${credits === 1 ? 'credit' : 'credits'}`,
      deleteCourseAria: (code) => `Delete course "${code}"`,
      instructorPrefix: 'Instructor:',
      schedulePrefix: 'Schedule:',
      termPrefix: 'Term:',
      pendingWorksCount: (count) => `${count} pending ${count === 1 ? 'work' : 'works'}`,
      notesCountLabel: (count) => `${count} ${count === 1 ? 'note' : 'notes'}`,
      confirmSubmitTitle: 'Mark work as submitted?',
      confirmSubmitDesc:
        'Once marked as submitted, this record is locked to preserve your submission history. You can still delete it later if needed.',
      detailWork: (title) => `Work: ${title}`,
      detailDueWeight: (dueDate, weightPct) => `Due: ${dueDate} · ${weightPct}% weight`,
      confirmSubmitBtn: 'Confirm Submitted',
    },
    enums: {
      calendarCategory: {
        Personal: 'Personal',
        College: 'College',
        Fitness: 'Fitness',
        Work: 'Work',
        Other: 'Other',
      },
      taskCategory: {
        Personal: 'Personal',
        Work: 'Work',
        College: 'College',
        Fitness: 'Fitness',
        Design: 'Design',
      },
      taskPriority: {
        low: 'Low',
        medium: 'Medium',
        high: 'High',
      },
      habitCategory: {
        Health: 'Health',
        Study: 'Study',
        Focus: 'Focus',
        Routine: 'Routine',
      },
      mealType: {
        Breakfast: 'Breakfast',
        Lunch: 'Lunch',
        Dinner: 'Dinner',
        Snack: 'Snack',
      },
      ideaKind: {
        Idea: 'Idea',
        Design: 'Design',
        Sketch: 'Sketch',
        Palette: 'Palette',
        Reference: 'Reference',
      },
      assignmentKind: {
        Assignment: 'Assignment',
        Project: 'Project',
        Exam: 'Exam',
        Lab: 'Lab',
        Presentation: 'Presentation',
      },
      assignmentStatus: {
        not_started: 'Not started',
        in_progress: 'In progress',
        ready_to_send: 'Ready to send',
        submitted: 'Submitted',
      },
    },
  },
};

export function getLocaleTag(language: AppLanguage): string {
  return language === 'pt-BR' ? 'pt-BR' : 'en-US';
}

export function formatTimeForLocale(date: Date, language: AppLanguage): string {
  if (language === 'pt-BR') {
    return date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function normalizeAppLanguage(val: unknown): AppLanguage {
  return val === 'en' ? 'en' : 'pt-BR';
}
