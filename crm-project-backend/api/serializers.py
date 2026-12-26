from dj_rest_auth.registration.serializers import RegisterSerializer 
from dj_rest_auth.serializers import LoginSerializer
from dj_rest_auth.serializers import UserDetailsSerializer
from django.conf import settings
from django.contrib.auth import get_user_model, authenticate
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from rest_framework import serializers
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from .models import CustomUser, Role, BranchManagement, SiteManagement, MessageTemplate
from .email_utils import normalize_smtp_password, resolve_email_connection
from rest_framework.exceptions import ValidationError
from django.core.validators import RegexValidator
import re

class CustomRegisterSerializer(RegisterSerializer):
    username = None  # disable username completely
    mobile_no = serializers.CharField(required=False, allow_blank=True, max_length=15)

    def get_cleaned_data(self):
        data = super().get_cleaned_data()
        data['mobile_no'] = self.validated_data.get('mobile_no', '')
        return data

    def save(self, request):
        user = super().save(request)
        user.mobile_no = self.validated_data.get('mobile_no', '')
        user.save()
        return user


User = get_user_model()

class CustomLoginSerializer(LoginSerializer):
    username = None
    email_or_mobile = serializers.CharField(required=True)
    password = serializers.CharField(style={'input_type': 'password'})

    def validate(self, attrs):
        email_or_mobile = attrs.get('email_or_mobile')
        password = attrs.get('password')

        if not email_or_mobile or not password:
            raise serializers.ValidationError("Both email/mobile and password are required.")

        user = authenticate(username=email_or_mobile, password=password)

        if not user:
            try:
                if '@' in email_or_mobile:
                    user = User.objects.get(email=email_or_mobile)
                else:
                    user = User.objects.get(mobile_no=email_or_mobile)
            except User.DoesNotExist:
                raise serializers.ValidationError("Invalid credentials.")
            if not user.check_password(password):
                raise serializers.ValidationError("Invalid credentials.")

        if not user.is_active:
            raise serializers.ValidationError("User account is disabled.")

        attrs['user'] = user
        return attrs



class CustomUserDetailsSerializer(UserDetailsSerializer):
    class Meta:
        model = CustomUser
        fields = ('id', 'email', 'mobile_no', 'first_name', 'last_name', 'role', 'profile_photo')
        read_only_fields = ()

    def validate_email(self, value):
        if value:
            value = value.strip().lower()
            request = self.context.get('request')
            if request and hasattr(request, 'user') and request.user.is_authenticated:
                if CustomUser.objects.filter(email__iexact=value).exclude(pk=request.user.pk).exists():
                    raise serializers.ValidationError("A user with this email address already exists.")
        return value

    def to_internal_value(self, instance):
        internal = super().to_internal_value(instance)

        full_name = instance.get("full_name")
        if full_name:
            parts = full_name.strip().split()
            internal['first_name'] = parts[0]
            internal['last_name'] = ' '.join(parts[1:]) if len(parts) > 1 else ""

        if "mobile_no" in instance:
            internal["mobile_no"] = str(instance["mobile_no"]).replace(" ", "").strip() 

        return internal       

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        rep['full_name'] = f"{instance.first_name or ''} {instance.last_name or ''}".strip()
        return rep
    


User = get_user_model()


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        email_clean = value.strip().lower()
        try:
            user = User.objects.get(email__iexact=email_clean)
        except User.DoesNotExist:
            raise serializers.ValidationError("No account found with this email.")
        self.context['user'] = user
        return email_clean

    def save(self):
        user = self.context['user']
        admin_email = getattr(settings, 'ADMIN_EMAIL', 'admin@example.com')
        configured_email = getattr(settings, 'EMAIL_HOST_USER', '')
        
        is_admin = (
            getattr(user, 'is_superuser', False) or 
            (admin_email and user.email and user.email.lower() == admin_email.lower()) or
            (configured_email and user.email and user.email.lower() == configured_email.lower()) or
            (hasattr(user, 'role') and user.role and user.role.name and user.role.name.lower() == 'admin')
        )

        user_display_name = f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email

        if is_admin:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = PasswordResetTokenGenerator().make_token(user)

            frontend_url = getattr(settings, "FRONTEND_URL", None) or "http://localhost:5173/password-reset-confirm"
            reset_link = f"{frontend_url}/{uid}/{token}/"

            subject = "Admin Password Reset Request"
            body = (
                f"Hello Admin ({user_display_name}),\n\n"
                f"We received a request to reset your password for AKSN CRM Admin account.\n\n"
                f"Please click the link below to set a new password:\n"
                f"{reset_link}\n\n"
                f"If you did not request this, please ignore this email.\n\n"
                f"Regards,\nAKSN CRM Security Team"
            )

            recipients = list(set(filter(None, [user.email, admin_email])))
            try:
                conn, from_email, _ = resolve_email_connection()
                email_msg = EmailMultiAlternatives(subject, body, from_email, recipients, connection=conn)
                email_msg.send(fail_silently=False)
            except Exception as e:
                print("Failed to send admin reset email:", e)

            return {
                "detail": "Admin password reset link sent to your email address.",
                "is_admin": True,
                "user_id": user.pk,
                "email": user.email
            }
        else:
            # Staff user request -> send email notification to Admin
            subject = f"Password Change Requested by Staff: {user_display_name}"
            body = (
                f"Hello Admin,\n\n"
                f"Staff member '{user_display_name}' ({user.email}) has submitted a password change request in AKSN CRM.\n\n"
                f"Staff Details:\n"
                f"- Name: {user_display_name}\n"
                f"- Email: {user.email}\n"
                f"- User ID: {user.pk}\n\n"
                f"Please log in to AKSN CRM and go to Accounts / Staff Management to update their password.\n\n"
                f"Regards,\nAKSN CRM Notification System"
            )

            recipients = list(set(filter(None, [configured_email, admin_email])))
            try:
                conn, from_email, _ = resolve_email_connection()
                email_msg = EmailMultiAlternatives(subject, body, from_email, recipients, connection=conn)
                email_msg.send(fail_silently=False)
            except Exception as e:
                print("Failed to send staff request email to admin:", e)

            return {
                "detail": f"Password change request for staff user ({user.email}) has been submitted to Admin.",
                "is_admin": False,
                "user_id": user.pk,
                "user_name": user_display_name,
                "email": user.email
            }


class PasswordResetConfirmSerializer(serializers.Serializer):
    uidb64 = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate(self, attrs):
        uidb64 = attrs.get("uidb64")
        token = attrs.get("token")
        new_password = attrs.get("new_password")

        try:
            uid = urlsafe_base64_decode(uidb64).decode()
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError({"uidb64": "Invalid UID."})

        token_generator = PasswordResetTokenGenerator()
        if not token_generator.check_token(user, token):
            raise serializers.ValidationError({"token": "Invalid or expired token."})

        user.set_password(new_password)
        user.save()

        return {"detail": "Password has been reset successfully."}

# ---RoleSerializer----
class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ('id', 'name', 'permissions')
        read_only_fields = ('id',)

# Staff Profile section
class RoleFlexibleField(serializers.RelatedField):
    """
    Accepts either:
      - integer id (e.g. 3)
      - string id (e.g. "3")
      - role name (e.g. "staff" or "Staff")
    Represents role in responses as {"id": id, "name": name, "permissions": permissions}
    """
    def to_internal_value(self, data):
        # integer id or numeric string -> pk
        if isinstance(data, int) or (isinstance(data, str) and data.isdigit()):
            try:
                pk = int(data)
                return Role.objects.get(pk=pk)
            except Role.DoesNotExist:
                raise ValidationError(f"Role with id={data} does not exist.")
        # string -> treat as name (case-insensitive)
        if isinstance(data, str):
            try:
                return Role.objects.get(name__iexact=data)
            except Role.DoesNotExist:
                raise ValidationError(f"Role with name='{data}' does not exist.")
        raise ValidationError("Invalid role value. Provide a role id or name.")

    def to_representation(self, value):
        return {
            "id": value.id,
            "name": value.name,
            "permissions": value.permissions or {}
        }


PHONE_10_DIGIT_RE = r'^\d{10}$'
phone_validator = RegexValidator(
    regex=PHONE_10_DIGIT_RE,
    message='Mobile number must consist of exactly 10 digits.'
)

class AddStaffSerializer(serializers.ModelSerializer):
    # enforce 10 digits when mobile_no is provided
    mobile_no = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
        max_length=15,
        help_text="10 digit mobile number (digits only)."
    )

    role = RoleFlexibleField(queryset=Role.objects.all(), required=False)
    password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = CustomUser
        fields = ('id', 'email', 'mobile_no', 'first_name', 'last_name', 'role', 'password', 'date_joined', 'is_active')
        read_only_fields = ('id', 'date_joined')

    def validate(self, attrs):
        # strip whitespace from mobile if present
        mobile = attrs.get('mobile_no')
        if mobile is not None:
            mobile = str(mobile).strip() if isinstance(mobile, str) else mobile
            if not mobile:
                attrs['mobile_no'] = None
            else:
                attrs['mobile_no'] = mobile

        # require at least one contact (email or mobile)
        effective_email = attrs.get('email') if 'email' in attrs else (getattr(self.instance, 'email', None) if self.instance else None)
        effective_mobile = attrs.get('mobile_no') if 'mobile_no' in attrs else (getattr(self.instance, 'mobile_no', None) if self.instance else None)
        if not effective_email and not effective_mobile:
            raise serializers.ValidationError("Either email or mobile_no is required.")

        mobile = attrs.get('mobile_no')
        if mobile:
            if not re.match(PHONE_10_DIGIT_RE, mobile):
                raise serializers.ValidationError({"mobile_no": "Mobile number must be exactly 10 digits."})
            # Check uniqueness against other users
            qs = CustomUser.objects.filter(mobile_no=mobile)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError({"mobile_no": "A user with this mobile number already exists."})

        return attrs

    def _creator_is_admin_or_subadmin_or_super(self, creator):
        if creator is None:
            return False
        if getattr(creator, 'is_superuser', False):
            return True
        creator_role_name = getattr(getattr(creator, 'role', None), 'name', '') or ''
        return creator_role_name.lower() in ('admin', 'subadmin')

    def create(self, validated_data):
        request = self.context.get('request', None)
        creator = getattr(request, 'user', None)

        if 'role' not in validated_data or not validated_data.get('role'):
            raise serializers.ValidationError({"role": "Role is required."})
        if 'password' not in validated_data or not validated_data.get('password'):
            raise serializers.ValidationError({"password": "Password is required."})

        requested_role = validated_data.pop('role')  # Role instance from RoleFlexibleField
        password = validated_data.pop('password')

        if not self._creator_is_admin_or_subadmin_or_super(creator):
            raise ValidationError("You do not have permission to assign roles.")

        if not validated_data.get('mobile_no'):
            validated_data['mobile_no'] = None

        # create user via manager
        user = CustomUser.objects.create_user(role=requested_role, password=password, **validated_data)
        user.is_staff = True
        user.save()
        return user

    def update(self, instance, validated_data):
        request = self.context.get('request', None)
        creator = getattr(request, 'user', None)

        requested_role = validated_data.get('role', None)
        if requested_role is not None:
            if not self._creator_is_admin_or_subadmin_or_super(creator):
                raise ValidationError("You do not have permission to change role.")
            instance.role = requested_role
            validated_data.pop('role', None)

        if 'password' in validated_data:
            instance.set_password(validated_data.pop('password'))

        # ensure mobile_no is properly updated or cleared to None
        if 'mobile_no' in validated_data:
            mobile = validated_data.pop('mobile_no')
            if isinstance(mobile, str):
                mobile = mobile.strip() or None
            instance.mobile_no = mobile

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()
        return instance




# --------------------------------------------------------------------------------
# Branch Management Serializer
# --------------------------------------------------------------------------------


class BranchSerializers(serializers.ModelSerializer):
    full_address = serializers.SerializerMethodField()
    has_mail_config = serializers.SerializerMethodField()
    mail_sender_email = serializers.SerializerMethodField()
    clear_mail_password = serializers.BooleanField(write_only=True, required=False, default=False)

    class Meta:
        model = BranchManagement
        fields = "__all__"
        read_only_fields = ("created_at", "updated_at")
        extra_kwargs = {
            "email": {"required": False, "allow_null": True, "allow_blank": True},
            "branch_code": {"required": False, "allow_null": True, "allow_blank": True},
            "primary_contact": {"required": False, "allow_null": True, "allow_blank": True},
            "address": {"required": False, "allow_null": True, "allow_blank": True},
            "city": {"required": False, "allow_null": True, "allow_blank": True},
            "state": {"required": False, "allow_null": True, "allow_blank": True},
            "state_code": {"required": False, "allow_null": True, "allow_blank": True},
            "smtp_email": {"required": False, "allow_null": True, "allow_blank": True},
            "smtp_app_password": {"write_only": True, "required": False, "allow_null": True, "allow_blank": True},
            "smtp_host": {"required": False, "allow_blank": True},
            "smtp_port": {"required": False},
        }

    def get_has_mail_config(self, obj):
        return obj.has_mail_config

    def get_mail_sender_email(self, obj):
        return obj.effective_smtp_email

    def validate_smtp_email(self, value):
        cleaned = (value or "").strip()
        return cleaned or None

    def create(self, validated_data):
        validated_data.pop("clear_mail_password", False)
        raw_pwd = validated_data.get("smtp_app_password")
        if raw_pwd:
            validated_data["smtp_app_password"] = normalize_smtp_password(raw_pwd)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        clear_pwd = validated_data.pop("clear_mail_password", False)
        if clear_pwd:
            validated_data["smtp_app_password"] = ""
        elif "smtp_app_password" in validated_data:
            raw_pwd = validated_data.get("smtp_app_password")
            if raw_pwd and str(raw_pwd).strip():
                validated_data["smtp_app_password"] = normalize_smtp_password(raw_pwd)
            else:
                # Keep existing saved password when blank on edit
                validated_data.pop("smtp_app_password", None)
        return super().update(instance, validated_data)

    def validate_name(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            raise serializers.ValidationError("Branch name is required.")
        qs = BranchManagement.objects.filter(name__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Branch with this name already exists.")
        return cleaned

    def validate_email(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            return None
        qs = BranchManagement.objects.filter(email__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Branch with this email already exists.")
        return cleaned

    def validate_branch_code(self, value):
        cleaned = (value or "").strip()
        if not cleaned:
            return None
        qs = BranchManagement.objects.filter(branch_code__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Branch with this code already exists.")
        return cleaned

    def get_full_address(self, obj):
        loc = ", ".join(filter(None, [obj.address, obj.city, obj.state]))
        if obj.pincode:
            return f"{loc} - {obj.pincode}" if loc else str(obj.pincode)
        return loc
    

class SiteSerializers(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.name', read_only=True)
    customer_code = serializers.CharField(source='customer.customer_code', read_only=True)
    lead_name = serializers.CharField(source='lead.company_name', read_only=True)
    has_project = serializers.SerializerMethodField()
    project_details = serializers.SerializerMethodField()

    def _get_latest_project(self, obj):
        if hasattr(obj, '_cached_latest_project'):
            return obj._cached_latest_project
        prefetched = getattr(obj, '_prefetched_objects_cache', None) or {}
        if 'projects' in prefetched:
            projs = list(obj.projects.all())
            latest = max(projs, key=lambda p: p.id) if projs else None
        else:
            latest = obj.projects.order_by('-id').first()
        obj._cached_latest_project = latest
        return latest

    def get_has_project(self, obj):
        try:
            return self._get_latest_project(obj) is not None
        except Exception:
            return False

    def get_project_details(self, obj):
        try:
            proj = self._get_latest_project(obj)
            if proj:
                return {
                    "id": proj.id,
                    "project_code": proj.project_code,
                    "project_stage": proj.project_stage,
                    "project_value": str(proj.project_value) if proj.project_value is not None else "0",
                }
        except Exception:
            pass
        return None

    class Meta:
        model = SiteManagement
        fields = "__all__"
        read_only_fields = ("site_shortcut", "created_at", "updated_at")

    def create(self, validated_data):
        if "product_items" in validated_data:
            from lead_management.serializers import normalize_product_items

            items = normalize_product_items(validated_data.get("product_items"))
            validated_data["product_items"] = items
            if items and not validated_data.get("products"):
                validated_data["products"] = [it["name"] for it in items if it.get("name")]
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if "product_items" in validated_data:
            from lead_management.serializers import normalize_product_items

            items = normalize_product_items(validated_data.get("product_items"))
            validated_data["product_items"] = items
            if "products" not in validated_data or validated_data.get("products") is None:
                validated_data["products"] = [it["name"] for it in items if it.get("name")]
        return super().update(instance, validated_data)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        from lead_management.serializers import normalize_product_items

        raw_items = getattr(instance, "product_items", None) or getattr(instance, "products", None)
        data["product_items"] = normalize_product_items(raw_items)
        return data


class MessageTemplateSerializer(serializers.ModelSerializer):
    channel_display = serializers.CharField(source='get_channel_display', read_only=True)
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = MessageTemplate
        fields = [
            'id',
            'name',
            'channel',
            'channel_display',
            'category',
            'category_display',
            'subject',
            'body',
            'is_active',
            'created_at',
            'updated_at',
            'created_by',
            'created_by_name',
        ]
        read_only_fields = ('id', 'created_at', 'updated_at', 'created_by')

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return None
        return obj.created_by.first_name or obj.created_by.email or str(obj.created_by)


    