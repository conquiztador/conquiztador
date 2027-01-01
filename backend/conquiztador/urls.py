"""conquiztador URL Configuration

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/3.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from conquiztador.contrib.points.views import LeaderboardView, PointsViewSet
from conquiztador.contrib.questions.views import (CategoryViewSet,
                                                  QuestionViewSet)
from conquiztador.contrib.users.views import (ConfirmEmailView,
                                              ObtainAuthToken,
                                              PasswordResetConfirmView,
                                              PasswordResetView, UserViewSet)

router = DefaultRouter()
router.register(r"users", UserViewSet, basename="user")
router.register(r"questions", QuestionViewSet, basename="question")
router.register(r"categories", CategoryViewSet, basename="category")
router.register(r"points", PointsViewSet, basename="points")


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(router.urls)),
    path("api/leaderboard/", LeaderboardView.as_view(), name="leaderboard"),
    path("api/auth/", include("rest_framework.urls")),
    path("api/token/", ObtainAuthToken.as_view()),
    path("api/confirm-email/", ConfirmEmailView.as_view()),
    path("api/password-reset/", PasswordResetView.as_view()),
    path("api/password-reset/confirm/", PasswordResetConfirmView.as_view()),
]

if settings.DEBUG:
    import debug_toolbar  # NOQA

    urlpatterns += [path("__debug__/", include(debug_toolbar.urls))]
