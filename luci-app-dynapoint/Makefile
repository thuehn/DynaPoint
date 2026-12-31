# Copyright (C) 2026 LEDE project (Tobias Ilte)
#
# This is free software, licensed under the GNU General Public License v3.

include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-dynapoint
PKG_VERSION:=1.0
PKG_RELEASE:=2
PKG_MAINTAINER:=Tobias Ilte <tobias.ilte@campus.tu-berlin.de>
PKG_LICENSE:=GPL-3.0-or-later
PKG_LICENSE_FILES:=LICENSE

LUCI_TITLE:=LuCI Support for DynaPoint
LUCI_DEPENDS:=+luci-base +dynapoint
LUCI_PKGARCH:=all

include $(TOPDIR)/feeds/luci/luci.mk
