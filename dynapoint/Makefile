#
# Copyright (C) 2016-2026 Tobias Ilte <tobias.ilte@campus.tu-berlin.de>
#
# This is free software, licensed under the GNU General Public License v3.0 or later.
# See /LICENSE for more information.
#

include $(TOPDIR)/rules.mk

PKG_NAME:=dynapoint
PKG_VERSION:=1.0
PKG_RELEASE:=6
PKG_MAINTAINER:=Tobias Ilte <tobias.ilte@campus.tu-berlin.de>
PKG_LICENSE:=GPL-3.0-or-later
PKG_LICENSE_FILES:=LICENSE

include $(INCLUDE_DIR)/package.mk

define Package/dynapoint
    SECTION:=net
    CATEGORY:=Network
    SUBMENU:=Wireless
    DEPENDS:=+uclient-fetch
    PKGARCH:=all
    MAINTAINER:=Tobias Ilte <tobias.ilte@campus.tu-berlin.de>
    TITLE:=Dynamic access point manager
endef

define Package/dynapoint/description
Dynapoint uses a BusyBox ash script to allow dynamic access point creation
and deletion depending on changes of certain network conditions.
endef

define Package/dynapoint/conffiles
/etc/config/dynapoint
endef

define Build/Compile
	true
endef

define Package/dynapoint/install
	$(INSTALL_DIR) $(1)/usr/sbin
	$(INSTALL_BIN) ./src/dynapoint $(1)/usr/sbin/
	$(INSTALL_DIR) $(1)/etc/init.d
	$(INSTALL_BIN) ./files/dynapoint.init $(1)/etc/init.d/dynapoint
	$(INSTALL_DIR) $(1)/etc/config
	$(INSTALL_DATA) ./files/dynapoint.config $(1)/etc/config/dynapoint
endef

$(eval $(call BuildPackage,dynapoint))
